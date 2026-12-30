# ReumaNEXus · Plan de implementación de lupus y Sjögren

> Referencia histórica. Consultar la [continuidad de ReumaNEXus](reuma/CONTINUIDAD_REUMANEXUS.md), el [contrato actual](manual-tecnico/04-excel-reuma.md) y la [evidencia por ruta](ops/tramos/REU-15.md). Traducir las posiciones de los casos antiguos por clave. Consultar el maestro de pendientes antes de ejecutar el plan.

> [REU-07 · Cabecera, diagnósticos y biomarcadores](REU07_CABECERA.md). #1188 en revisión sobre #1184. Primera visita y seguimiento de AR, APs, EspA, LES y Sjögren. V2 conserva 646 columnas. La plantilla opcional añade `Situacion_Diagnostica` en la posición 647. Sin fusión ni publicación.

PROMueve Extremadura · 27 de diciembre de 2026 · R01 · Plan de referencia previo a la ejecución

## Estado de la rama de revisión · #1179

El plan original se conserva abajo. Su descripción de defectos corresponde a la base bcccb395. El alcance autorizado en esta rama termina en REU-05. Las instrucciones sobre trabajos posteriores son planificación, sin cambios de esquema ni autorización de ejecución. La base integrada y la demo servida se consultan por separado.

- **Plan clínico.** Primera visita y seguimiento de LES y Sjögren. Conservar la cabecera y diagnósticos reales con CIE, las decisiones profesionales y el tratamiento nativo de Reuma. Analítica y riñón/orina compartidos con AR, APs y EspA. La siguiente dependencia es REU-06, lectura y exportación con compatibilidad del libro vigente. Coordinar con la propuesta R04 de rediseño de las 646 posiciones antes de cambiar el contrato.
- **Plan de captura de informes.** #1048, fase posterior. PDF o texto pegado, extracción limitada al diccionario de campos admitidos, revisión explícita y vinculación a muestra y paciente. Conservar fechas, método y unidad para seguimiento longitudinal. Sin ingestión automática ni cambios en este tramo.

### Comprobaciones de la rama

Datos exclusivamente sintéticos. Repetir con Node y Playwright en PATH. La opción --referencia de la prueba de navegador es para el commit de caracterización REU-00. El resto del plan describe pasos completos y estado inicial.

| Caso | Base · primera y seguimiento | Candidato · qué se comprueba |
|---|---|---|
| QA01 | Ocular 1 producía SDI 1 | Se conserva 427, 368 queda vacía. Doce ceros permiten 0. |
| QA02 y QA05 | Constitucional bajo producía 3 y el selector permitía alto | 480 conserva 1 sin total en 443. SNC conserva 2 para moderado. Lectura inválida excluida. |
| QA03 | Diez NO sin tocar | Diez ND o SI, NO y ocho ND. Fuera de patología NA. Recuperación con F5. |
| QA04 | La retirada dejaba el detalle en 371 | Estado No en 370, detalle ND en 371, sin texto residual tras recarga. No se toca el historial. |
| QA06 y QA07 | La nota omitía dolor 7, PCR 2 mg/dL y VSG 13 | General y específica por separado, con aviso de revisión. Fila de 646, nota y generador FH. Sin fecha de muestra no se asume equivalencia. |
| QA08 | Artritis positiva producía 4 y 23 NO | Se conserva #1083. La revisión de los ítems del SLEDAI-2K se reserva a REU-11A. |
| QA09 | ESSPRI independiente | Con 6, 3 y 0 se obtiene 3,00. Quitar el cero vuelve a dejarlo vacío. |

Ejecutar `node tools/reuma_les_sjogren_check.mjs` y `node tools/reuma_les_sjogren_browser_check.mjs`. En navegador se accede con libro sintético y se utilizan controles, recarga y portapapeles. La solicitud se verifica mediante el botón y el portapapeles, sin enviarla. En los casos discordantes se comprueban ANA general (269) y título (385 o 460), y en Sjögren los dos FR (10 y 461). El cálculo y la lectura de agregados antiguos se prueban aparte. Un agregado sin dominios informados conserva su valor histórico con advertencia de cobertura en ficha y tabla. Una combinación parcial, inválida o incoherente se excluye del índice. No se reescriben los originales.

La prueba no certifica uso real ni un ciclo completo de importación longitudinal. Para revertir, retirar los commits de este tramo en orden inverso dentro de una rama aislada y regenerar las versiones de recursos. Sin tocar la demo.

## Decisión y punto de partida

**Primer resultado que buscamos.** Que una visita a medio rellenar pueda conservarse sin convertirse en una valoración completa al generar la nota, la fila de Excel, la solicitud o la siguiente visita. La primera entrega corrige ese riesgo en las dos enfermedades con el libro actual. Después se activa la captura nueva.

| Orden | Entrega | Qué permite darla por terminada |
|---|---|---|
| 1 · REU-00 a 05 | Reproducir y proteger las salidas de lupus y Sjögren | Ausencias, índices parciales, brote retirado y mediciones discordantes tienen una prueba en ambas visitas. No se mueve ninguna de las 646 posiciones. |
| 2 · REU-06 a 09 | Contrato de datos y componentes de las cinco patologías | Se puede registrar una muestra una vez, recuperarla desde el libro y verla en la fecha correcta. Las diez rutas comparten los bloques transversales. |
| 3 · REU-10 y 11 | Lupus, primera visita y seguimiento | Se distingue lo que ocurrió antes, lo que sucede hoy, el daño acumulado y el impacto percibido. |
| 4 · REU-12 y 13 | Sjögren, primera visita y seguimiento | Las respuestas de la persona, las pruebas objetivas y la actividad sistémica se conservan por separado. |
| 5 · REU-14 a 16 | Continuidad, regresión y documentación | Los datos sobreviven a la reapertura. Se reconcilian las salidas y se documentan límites antes de publicar. |
| Posterior · #1048 | Adjuntar PDF o pegar texto de analítica | El profesional revisa propuestas antes de incorporarlas al mismo registro manual. No condiciona las entregas 1 a 5. |

### Qué queda decidido

- **Producto aprobado por Silvia.** Bloques comunes para AR, APs, EspA, LES y Sjögren en primera visita y seguimiento. Se conserva la entrada de Reuma, la asociación del CIE-10 al primario, el tratamiento vigente y la captura estructurada. Registrar una respuesta por variable, ítem, articulación y lado. Sin «Fuente principal».
- **Propuesta de ejecución.** Las secuencias, nombres técnicos, adaptadores, prioridades y pruebas de este documento preparan el desarrollo. Las maquetas de LES 03 y Sjögren 01 orientan el funcionamiento. Para implementar se utilizarán los componentes de la app. El bloqueo de identidad ficticia de la maqueta no se traslada a producción.
- **Pendiente del equipo clínico.** Versión y omisiones de los instrumentos, mínimos por visita, circuitos de coordinación y equivalencia de medidas. El trabajo de protección y compatibilidad puede avanzar. Solo se retiene la función que dependa de la decisión pendiente.
- **Fuera de esta entrega.** Otro motor de tratamientos, ficha integral del medicamento antes del servidor, nuevo importador de Farmacia, cambio de plataforma, automatización de decisiones y automatización de la lectura de informes. No se adelanta una migración global del Excel.

### Por dónde se empieza

Preparar REU-00 con los casos QA01–QA09 en un entorno aislado. Continuar con REU-01 y REU-02 para impedir que el SDI y el ESSDAI incompletos parezcan resultados finales. Con esa base se corrigen las manifestaciones sin revisar y los datos retirados. La primera entrega tiene valor propio aunque el rediseño del libro siga abierto.

## Los bloques comunes

Los cinco diagnósticos comparten la definición del dato, los controles y las reglas de salida. Cada patología decide qué se muestra y qué queda plegado. En el seguimiento se muestra el dato previo fechado al lado de la captura actual. Ver un valor anterior no equivale a volver a medirlo.

| Bloque | Primera visita | Seguimiento | Condición de aceptación |
|---|---|---|---|
| Identificación | CIP, nombre y apellidos opcionales, fecha de visita, sexo y nacimiento | Misma identidad y campos actuales de inicio y tratamiento en lectura | Respetar búsqueda, profesional, centro, permisos de edición y ausencia de historia. Separar dos actos del mismo día. |
| Diagnóstico | Conservar «Sospecha diagnóstica», primario y secundario opcional. Añadir la situación diagnóstica propia donde proceda | Conservar el diagnóstico de trabajo registrado y permitir revisión expresa | Primario gobierna patología y código. Situación en estudio no equivale a confirmación. El secundario no cambia la ruta. |
| Biomarcadores | Adaptativos por diagnóstico. ANA en LES. ANA y FR en Sjögren | Referencia histórica con fecha y nuevo resultado si se ha realizado | Una determinación por analito y muestra. Un positivo no da título ni patrón. Evitar valores cruzados con HLA-B27. |
| Historia y cambios | Motivos, inicio, antecedentes, comorbilidades, hábitos y tratamientos previos | Novedades, episodios, atención no programada, exposición y tareas pendientes | No reinterrogar todos los antecedentes por defecto. Un brote resuelto puede coexistir con ausencia de brote actual. |
| Impacto y exploración | Escalas con pregunta, informante, periodo, versión y respuestas. Mapa articular nativo cuando proceda | Comparar en la misma escala y volver a registrar por ítem | Conservar articulación, lado y atributo. La muestra bilateral abreviada del prototipo no sustituye al mapa de Reuma. |
| Analítica | Fecha, VSG, PCR y unidad visibles. Hemograma y lípidos plegables. Riñón y orina según perfil | Misma entrada, más último valor comparable, fecha y unidad | Una medida se reutiliza en nota, cálculo, datos y vistas. El profesional no la reescribe para cada destino. |
| Tratamiento | Previos en anamnesis y plan terapéutico separados | Continuar o cambiar con decisión explícita | Reutilizar líneas, catálogo, pautas y controles existentes. Ninguna decisión clínica se deduce de la búsqueda. |
| Prebiológico y coordinación | Analítica y Medicina Preventiva independientes. Conservar observaciones vigentes, acuerdos y próxima revisión | Revisar pendientes, resultado y responsable si corresponde | Sin estado, NO_SOLICITADA, SOLICITADA_PENDIENTE y OK se distinguen. Una analítica cargada nunca marca OK. |
| Cierre | Resumen generado, pendientes y acciones existentes | Cambios respecto a referencia, pendientes y revisión | Conservar controles de TXT, copia de fila, solicitud FH y nuevo paciente. JSON de la maqueta solo para pruebas. |

### Reglas de interacción

Botones para una opción, chips para varias y listas para catálogos extensos. Pulsar de nuevo permite retirar la selección. «Ninguna» o «Sin hallazgos» son excluyentes. Un chip sin activar permanece sin respuesta. Los detalles dependientes salen del acto activo al retirar su condición. No deben reaparecer por F5, al cambiar de paciente o al reabrir el registro.

El secundario se elige con búsqueda y catálogo extensible. Conservar diagnósticos históricos literales y dar salida a opciones sin codificar. La lista limitada de la maqueta no puede hacer perder otros diagnósticos. El CIE-10 del primario procede de la tabla compartida existente, en la posición 580. LES usa M32.9 y Sjögren M35.00 según esa tabla. No asignar un código al secundario a partir del primario. Mantener la consulta monográfica condicionada al centro y la patología y la cautela de codificación de EspA.

El color acompaña al texto. Estado seleccionado, pendiente o no revisado reconocible por teclado y lector de pantalla. Mantener el lenguaje visual de Reuma, las ayudas y los plegables. Revisar a 1366 y 390 píxeles, zoom 200 %, retorno de foco y navegación sin perder respuestas.

### Tratamiento que se conserva

| Contexto | Controles de Reuma | Qué debe mantenerse |
|---|---|---|
| Previo | Sistémicos, FAMEs y biológicos | Fármaco, dosis, vía, pauta y «Otra pauta». Sin inducción en previos. |
| Plan inicial | Las mismas tres familias y líneas adicionales | Inducción explícita solo en biológico de plan. Planificado y activo son estados distintos. |
| Continuar | Adherencia y ajuste | Estructurar tipo de ajuste sin perder el contenido clínico. Excluir el cambio retirado de todas las salidas. |
| Cambiar | Motivo, efectos adversos, líneas nuevas | Conservar detalle por línea e inducción explícita en biológicos de cambio. Sin interpretar la causa por el fármaco elegido. |
| Sjögren | Finalidad vinculada a la línea | Identificar si es sintomática, inmunomoduladora u otra cuando se declare. Mantener los cuidados sin receta y los cuatro campos históricos. |

El nombre por sí solo no rellena nada. Mantener la política vigente de propuestas editables tras elegir una presentación explícita y respetar las ediciones. No deducir pauta, inducción ni validación. Conservar la identidad disponible, incluido código nacional cuando se conoce el envase y número de registro o ID local cuando proceda. El trabajo de identificación R03.2 es transversal. No reconstruir identificadores de históricos solo por nombre. Si una cuarta línea no cabe en una salida, impedir la pérdida silenciosa sin borrar el borrador.

## Analítica y seguimiento longitudinal

**Un único registro por resultado.** Propuesta para el primer incremento manual. Las claves son lógicas y no fijan todavía columnas nuevas. Sangre y orina tienen fecha propia. El resto de pruebas mantiene su fecha cuando sea distinta. AR, APs y EspA muestran el bloque renal plegado de inicio. LES y Sjögren lo muestran abierto.

| Clave propuesta | Captura estructurada | Unidad o regla | Correspondencia vigente |
|---|---|---|---|
| sangre.fecha | Fecha de extracción | Independiente de visita e informe. Hora opcional si consta | Añadir al contrato de muestra |
| sangre.vsg | Número | mm/h | General 145. Revisar también 396 y 474 |
| sangre.pcr | Número y selector de unidad | mg/L o mg/dL. No preseleccionar por centro ni magnitud | 144 y 567. Revisar 395 y 473 |
| sangre.hb | Hemoglobina | g/dL | Ampliación común |
| sangre.leucocitos | Recuento absoluto | por µL | Ampliación común |
| sangre.plaquetas | Recuento absoluto | por µL | Ampliación común |
| sangre.colesterol_total | Número | mg/dL | 593 |
| sangre.trigliceridos | Número | mg/dL | 594 |
| sangre.hallazgos | Anemia, leucopenia, linfopenia, trombocitopenia, otras, sin hallazgos | Una selección por hallazgo. No generar diagnósticos a partir de cifras | 397 y textos históricos solo como referencia |
| sangre.creatinina | Número | mg/dL | 394 en LES. Extender sin copiar a ciegas |
| sangre.filtrado | Número, comparador y método si consta | mL/min/1,73 m². Conservar el valor informado | Ampliación común |
| orina.fecha | Fecha de recogida | No copiar la fecha sanguínea de forma implícita | Añadir al contrato de muestra |
| orina.metodo | 24 horas, cociente proteína/creatinina, pendiente o no realizado | Mostrar solo el control aplicable | Separar el campo histórico 392 de LES |
| orina.proteinas_24h | Número | mg/24 h | Serie independiente del cociente |
| orina.proteinas_creatinina | Número y unidad | mg/g, mg/mmol o g/g. No mezclar unidades en la curva | Sin reconstrucción desde texto ambiguo |
| orina.sedimento | Hematuria, leucocituria, cilindros, otros, sin hallazgos, no realizado | Alternativas excluyentes y resto multiselección | 393 en LES. Preservar el literal antiguo |

**Conservar al importar libros antiguos.** Las PCR específicas de LES y Sjögren están rotuladas en mg/L en el formulario revisado. La PCR general usa su propia unidad. Vincular cada resultado a la definición verificable de su versión. No prestar la unidad de una entrada a otra. Si no consta, mostrar «Unidad no consta» sin calcular, clasificar ni promediar. El trabajo publicado de #1160 sobre la PCR general debe mantenerse.

### Qué viaja con cada dato

| Nivel | Identificadores y atributos mínimos |
|---|---|
| Acto | Referencia interna del paciente, ID de acto, tipo, fecha, patología, contexto de centro y versión del esquema. La combinación CIP + fecha no es única. |
| Muestra | ID de muestra, tipo, fecha y hora si se conoce, identificador del laboratorio si existe. Permitir vincular la misma muestra a más de un acto sin duplicarla. |
| Resultado | ID, analito, método, comparación exacta o desigualdad, valor original, unidad original, estado, intervalo de referencia si consta y valor normalizado solo cuando sea seguro. |
| Revisión | Procedencia técnica automática, versión de extracción si aplica, profesional que confirma, momento y vínculo a una corrección previa. El reumatólogo no rellena un selector de fuente. |

### Cómo se leerá la evolución

1. Recuperar por paciente, analito y muestra. Ordenar por fecha de recogida. Si falta, conservar el resultado sin situarlo artificialmente en la curva. Distinguir última medición válida de última visita.
2. Mantener el valor original y normalizar únicamente con una conversión definida y probada. Un límite como «< 5» se muestra como límite. No usarlo como cinco, ni como cero.
3. Separar magnitudes, métodos y unidades incompatibles. Ofrecer fecha, diferencia y tendencia solo entre resultados comparables. Los huecos interrumpen la serie. Mantener visible su denominador.
4. Si la misma muestra se revisa de nuevo, reutilizar la observación. Dos muestras diferentes del mismo día siguen separadas. Un conflicto conserva ambas referencias y exige conciliación, sin ganar por orden de importación.

**Ejemplo sintético.** La muestra A del 10 de septiembre aporta PCR 2,4 mg/dL. Se revisa el día 16. La B del 20 de diciembre aporta 18 mg/L y se revisa el 27. La serie contiene 24 y 18 mg/L, diferencia de −6 mg/L. La nota conserva los valores originales. Un segundo uso de B no crea otro punto. Un resultado sin unidad se lista aparte. No se interpreta el cambio clínicamente.

## Lupus y Sjögren por visita

### Lupus eritematoso sistémico

| Apartado | Primera visita | Seguimiento |
|---|---|---|
| 1 · Entrada | Cabecera común, situación, motivos, años de síntomas y diagnóstico, comorbilidades, prevención, brotes previos y tratamientos | Fecha de referencia, evolución, brotes entre visitas, último episodio, urgencias, ingresos y conciliación |
| 2 · Impacto | Dolor, fatiga, salud global, actividad percibida, dolor nocturno, limitación, áreas afectadas y prioridades | Mismo enunciado y periodo cuando corresponda. Mostrar la última respuesta fechada y la actual por separado |
| 3 · Órganos y exploración | Antecedente y estado de hoy por sistema, manifestaciones detalladas y exploración compartida | Distinguir nuevo, persistente, recurrente, resuelto y en estudio. Conservar el lado en el examen articular |
| 4 · Pruebas | Bloque común, ANA con título y patrón si procede, anti-ADN con método y unidad, Sm, Ro, La, C3 y C4 | Conservar pruebas anteriores fechadas, identificar resultados nuevos y discrepancias. No duplicar PCR ni VSG |
| 5 · Actividad | Brote actual, intensidad, inicio y órganos. Global médica y 24 respuestas SLEDAI-2K | Valorar hoy por separado del episodio del intervalo. Al retirar un brote actual, excluir su detalle activo sin afectar episodios previos |
| 6 · Daño | Evaluación previa, fecha y estado de revisión. Diferenciar ítems de subtotales SDI | Última evaluación válida y fecha. Consultar, revisar o posponer no equivale a declarar cero |
| 7 · Tratamiento | Plan común y exposición a prednisona documentada en mg/día con fecha, incluido cero expreso | Adherencia y decisión en el componente común. No deducir exposición de una línea histórica |
| 8 · Cierre | Actividad, daño e impacto separados. Identificar lo pendiente | Cambios, referencia, tareas, responsables, revisión y consistencia de salidas |

**SLEDAI-2K.** El criterio vigente #1083 considera negativos los ítems sin marcar cuando ya hay uno positivo. La propuesta aprobada de producto sustituye esa inferencia por respuestas individuales y confirmación explícita de los restantes revisados. Conservar «Sin actividad» como acción expresa. Nunca pisar pendientes ni positivos. Reconciliar contrato, instrumento, ventana, reglas de atribución y pruebas previas antes de activar la modificación. No recalcular históricos con el criterio nuevo.

**SDI.** La protección inmediata impide producir un índice final a partir de uno o varios subtotales incompletos. El indicador de cobertura de doce dominios no demuestra que estén evaluados todos los ítems ni que se cumpla su definición temporal. La maqueta de dominios no reemplaza al instrumento. Conservar los subtotales originales. Obtener detalle, versión y validación del equipo antes de habilitar una nueva puntuación por ítems.

### Sjögren

| Apartado | Primera visita | Seguimiento |
|---|---|---|
| 1 · Entrada | Cabecera, motivo, contexto aislado o asociado, inicio, diagnóstico, factores de sequedad y previos | Cambios, atención no programada, tumefacción glandular nueva, resolución, actuación y conciliación |
| 2 · Síntomas y ESSPRI | Sequedad global, fatiga y dolor. Separar sequedad oral, ocular, global del paciente e impacto | Referencia fechada. Conservar cada respuesta. Media solo con las tres válidas. No reconstruir sequedad global desde oral y ocular |
| 3 · Manifestaciones | Antecedente y situación actual por sistema, síntoma o hallazgo, lateralidad y signos pendientes de valoración | Evolución, novedades y actuación sobre los hallazgos. No deducir un diagnóstico o un riesgo de linfoma del formulario |
| 4 · Pruebas | Analítica común, ANA y FR de cabecera, Ro, La, C3, C4, crioglobulinas y proteinograma | Distinguir resultado disponible, pendiente, no realizado y desconocido. Evitar dobles entradas |
| 5 · Actividad | Doce dominios ESSDAI con opciones propias, atribución profesional y cobertura | Nueva valoración independiente. Conservar nivel por dominio, incluso el cero. No puntuar si hay huecos o niveles inválidos |
| 6 · Ojo y boca | Schirmer y tinción por ojo y escala, flujo salival y método, biopsia e índice de focos, ecografía, salud oral y cuidados | Fecha y estado de cada prueba. Actualizar solo lo nuevo y revisar coordinación con Oftalmología, Odontología, Medicina Oral y Enfermería |
| 7 · Tratamiento | Plan común con finalidad vinculada a cada línea. Separar cuidados y tratamientos prescritos | Continuar o cambiar. No duplicar el plan en un segundo apartado farmacológico |
| 8 · Cierre | Percepción, actividad sistémica, pruebas y seguimiento pendientes | Mostrar por separado variación de síntomas y actividad. Ninguna derivación o solicitud automática |

**Niveles propuestos para contrastar con el instrumento del servicio.** En ESSDAI, constitucional, glandular y biológico admiten 0, 1 y 2. Sistema nervioso central admite 0, 2 y 3. Los otros ocho dominios admiten 0, 1, 2 y 3. Pendiente se almacena fuera de la escala. El código de moderada sigue siendo 2 aunque la opción baja no esté disponible. La posición del botón nunca define el nivel. Ver guía ESSDAI en Fuentes.

### Cuatro decisiones clínicas que no deben camuflarse como programación

| Decisión | Quién la debe cerrar | Mientras se resuelve |
|---|---|---|
| QA19 · SLEDAI-2K y SDI | Referente de LES y equipo de Reuma | Proteger resultados incompletos. No sustituir el cálculo por una suma de casillas de la maqueta. |
| QA20 · ESSDAI y ESSPRI | Referente de Sjögren y equipo de Reuma | Mantener cobertura, versión y respuestas. Validar traducción, definiciones, permisos, ejemplos límite y omisiones antes de activar reglas nuevas. |
| Dolor, fatiga, global y biomarcadores repetidos | Equipo clínico y responsable del dato | Comparar enunciado, periodo, informante, método y muestra. Si difieren, mantener etiquetas separadas. Si coinciden, una captura con varios consumidores. |
| Mínimos del acto y acciones de cierre | Reuma con Enfermería y FH cuando corresponda | Distinguir guardar un acto parcial, emitir una nota parcial y emitir un total. Un índice pendiente no invalida automáticamente el resto de la visita. |

## Contrato de datos y Excel

**Dos horizontes compatibles.** Conservar en el primer paquete las cinco hojas y la fila de 646 posiciones del contrato actual. Las variables verdaderamente nuevas solo se habilitan cuando estén verificadas su escritura y recuperación. Coordinar cada clave con el rediseño paralelo del Excel antes de cambiar el formato.

| Capa | Decisión propuesta | Comprobación |
|---|---|---|
| Captura | Una definición por concepto con código estable, opciones, unidad, dependencia, tipo de visita y regla de ausencia | La misma clave y semántica se usan en las cinco patologías cuando el concepto coincide |
| Acto | Aprovechar reuma-visit-act/v1 y las fronteras existentes. Separar cabecera, observaciones, respuestas, localizaciones, tratamiento y plan | El identificador del acto no depende solo de la fecha. Rehidratar el acto no debe cambiar la identidad del paciente |
| Adaptador 646 | Conservar nombres, orden y uso de cada celda. Mantener el generador único. Aplicar ND, NA y vacío según el tipo de campo | Exactamente 646 celdas, sin nuevas posiciones ni almacenar estructuras en comentarios. No presentar el formato antiguo como apto para información que no admite |
| Nuevo perfil | Un diccionario común, perfiles por patología y misma cabecera para las dos visitas de una misma hoja. Una sola operación de pegado por acto | Acordar con el trabajo de 646 la versión física antes de activar campos. Si aún no existe, avanzar con pruebas sintéticas internas y mantener desactivada su captura clínica |
| Lectura | Identificar versión por metadatos y cabeceras, conservar originales y normalizar al modelo del acto | Avisar y no importar silenciosamente un esquema ambiguo. Un histórico sin respuestas por ítem no se puede descomponer a partir de un total |
| Longitudinal | Recuperar por identificador, versión, pregunta, lado o muestra y estado de completitud | La última observación válida se muestra fechada. El dato de la visita actual puede seguir vacío |

### Reglas que evitan pérdidas

- **Estados del dato.** Un valor documentado, un negativo expreso, cero, pendiente, no realizado, sin valorar y no aplicable tienen significados distintos. En el contrato antiguo, SI y NO se usan en sus campos de estado, ND para ausencia no determinada y NA cuando no procede. Los resultados numéricos incompletos se dejan vacíos según el contrato. No introducir ND en una celda numérica si el lector no lo admite.
- **Compatibilidad sin pérdida.** Si un estado nuevo se reduciría a ND sin poder recuperarse, no habilitar ese estado como guardable en 646. Usar un perfil con capacidad suficiente. Si se intenta copiar a una versión incompatible, avisar antes de copiar, explicar qué falta y conservar el borrador. Nunca truncar, desplazar columnas ni pedir un segundo pegado manual.
- **Histórico no verificable.** Conservar total y fecha originales con indicación de cobertura desconocida cuando falte detalle. No fabricar ceros o negativos. Separar esos datos de series de resultados completos. Un NO procedente de una versión que lo generaba al omitir una pregunta no demuestra ausencia confirmada.
- **Granularidad.** Un código por respuesta, articulación, lado y atributo. Preservar etiquetas y versiones. El mismo recuento en lados opuestos tiene que producir dos mapas diferentes. Cada chip múltiple mantiene estado individual.
- **Seguridad de la lectura.** Un resultado que cambia de unidad, método u ojo tiene que conservar su identidad. Comparar por concepto y versión. No convertir automáticamente el SLEDAI histórico de la posición 366 en SLEDAI-2K.
- **Separación de destinos.** TXT resume lo pertinente. Excel conserva el detalle acordado. La solicitud FH solo recoge lo necesario y explícito. Panel y estadísticas excluyen los totales no válidos y enseñan cobertura. Una fila generada no prueba que el libro la haya guardado.

### Un fallo que hay que corregir dos veces en el código

En la revisión de R26.1, ambos recolectores de formularios convierten una casilla sin marcar en NO. Los constructores de columnas de LES y Sjögren también utilizan NO como valor por defecto. Corregir solo el control visual dejaría la segunda vía de error. El caso QA03 debe ejecutarse contra el acto, el exportador y el recorrido completo. El detalle técnico está en Fuentes.

## Lector de informes · fase posterior

**Historia de uso vinculada a #1048.** En primera visita o seguimiento, el reumatólogo podrá adjuntar un PDF o pegar el contenido de una analítica. La herramienta identificará únicamente los conceptos habilitados y propondrá completar los mismos campos que se utilizan a mano.

| Paso futuro | Comportamiento previsto | Si existe incertidumbre |
|---|---|---|
| 1 · Entrada | «Adjuntar PDF» y «Pegar analítica» junto a la captura manual. Procesamiento local por defecto. Comprobar paciente, episodio y fecha | Documento de otra persona, varios pacientes o identidad discordante bloquean la incorporación. Si no es verificable, exigir comprobación expresa antes de asociar |
| 2 · Extracción | Separar muestras, rótulos, valores, operadores, unidad, fecha de extracción, fecha de informe y rangos | No usar la fecha del informe como fecha de muestra. Un PDF escaneado sin texto fiable queda para revisión manual. OCR fuera del primer alcance |
| 3 · Correspondencia | Lista permitida de analitos y alias versionados por laboratorio. Guardar la localización de la evidencia durante la revisión | No interpretar una coincidencia textual ambigua. Distinguir PCR inflamatoria de pruebas moleculares y recuentos absolutos de porcentajes |
| 4 · Revisión | Tabla con fragmento mínimo, resultado, unidad, fecha, valor previo y propuesta. Permitir aceptar, corregir o descartar por elemento | Clasificar como nuevo, coincidente, conflictivo o no reconocido. Ningún conflicto ni campo editado se sobrescribe en silencio |
| 5 · Incorporación | Confirmar solo propuestas seleccionadas. Registrar identidad de muestra y dato validado. Reutilizar las reglas de la entrada manual | El mismo informe repetido no duplica puntos. Una rectificación conserva la referencia anterior y no reescribe actos cerrados |
| 6 · Evolución | Releer desde el libro y comprobar fecha, unidad, método, histórico y cobertura | No clasificar, promediar ni alimentar índices con valores no confirmados o incompatibles. Mantener siempre la vía manual |

**Alcance del diccionario.** Empezar por las variables aprobadas de la pestaña Analítica. Neutrófilos y enzimas hepáticas aparecen en la idea #1048 y quedan como candidatos pendientes de concretar. No se crean con ello nuevos campos obligatorios. Un informe no diagnostica, no valida un tratamiento y no modifica por sí mismo el prebiológico.

**Privacidad y validación.** Preparar casos sintéticos con los formatos de Badajoz, Mérida y Cáceres. No enviar informes clínicos a terceros ni conservar el PDF, texto pegado o identificadores en registros técnicos, almacenamiento del navegador o repositorios por defecto. Vaciar el material temporal al cancelar, confirmar o cambiar de paciente. Si se plantea persistencia documental o servicios externos, someter esa decisión a revisión específica antes de habilitarlos.

**Criterio para abrir la fase.** Disponer del diccionario versionado, referencias de formato autorizadas, identidad de muestra y relectura longitudinal funcionando. Medir por analito y centro concordancia de valor, unidad y fecha, omisiones, falsos reconocimientos y correcciones manuales. Un error de paciente, sobrescritura silenciosa o incorporación sin confirmar bloquea la entrega.

## Órdenes de trabajo

**Ámbito.** Solo planificación. Las referencias REU son locales al documento. Cada ficha hereda estas condiciones y constituye una propuesta de WO, no una orden abierta. Las rutas delimitan revisión y posibles cambios, no obligan a editar todos los archivos.

- **Base y HEAD esperado.** [promueve/nexus-v4](https://github.com/b32majus/Hub-Clinico-Badajoz/tree/bcccb395c42ec11c2185a0f843536ff96aaf72f0) en `bcccb395c42ec11c2185a0f843536ff96aaf72f0` para el inicio. En las siguientes, registrar el SHA real aceptado de la anterior, verificando la diferencia con la base y los trabajos paralelos. No adivinar un SHA futuro.
- **Preflight.** Verificar GitHub, PR e issues, estado del VPS, rama y worktree, cambios locales, `AGENTS.md`, `opencode.json`, agentes y permisos vigentes. Revisar índice, estado y contrato. Trabajar en rama o worktree aislado. No tocar main, la demo, sesiones Herdr ni trabajos ajenos.
- **Alcance.** Un objetivo verificable por orden. Si un hallazgo obliga a cambiar otro contrato, abrir una orden específica. No mezclar corrección de datos, migración, rediseño visual general o documentación ajena. Usar solo datos sintéticos.
- **QA.** Antes de corregir, guardar una prueba reproducible. Ejecutar el caso dirigido, los controles afectados y la prueba visible con interacción soportada. Una prueba antigua de comportamiento intencional solo cambia con la decisión que la sustituye. Conservar evidencia antes y después, incluida la relectura si se modifica una salida.
- **Reversión.** Registrar el punto de partida y el diff propio. Aislar o revertir únicamente el cambio de la orden, restaurar la lectura de la versión anterior y repetir el caso de control. Si hay un libro nuevo, conservar ambos originales y probar la vuelta sobre copias. No restaurar cambios ajenos ni reescribir históricos.
- **Git y autorización.** Este documento no autoriza cambios, commits, issues, pushes, PR, fusiones ni publicación. Al ejecutar se aplicará el alcance autorizado. Antes de una PR, verificar issue del alcance con `status:approved`. No reutilizar #719, #720 o #1052 como autorización automática. La rama de publicación exige autorización separada.
- **Reporte.** Base y HEAD final, ficheros, evidencia anterior y posterior, pruebas y resultados, pendientes, reversión, estado de Git y documentación afectada. Distinguir navegador, Excel, publicación y validación clínica.

### Secuencia y dependencias

La numeración es el orden recomendado para evitar que dos cambios simultáneos modifiquen los mismos recolectores. REU-11A se ejecuta tras REU-11 si está resuelta Q19. De lo contrario se registra como pendiente y se continúa con REU-12. REU-14 y REU-15 verifican la regla realmente activa. REU-00 y REU-15 cambian solo pruebas. REU-16 queda reservada a documentación.

### REU-00 · Fijar la referencia de las dos visitas

**Dependencia** — Inicio. **Casos** — QA01–09.

Preparar casos sintéticos y pruebas de caracterización. Conservar las salidas antes de corregir.

**Se acepta cuando** — Informe por caso con ruta, acción, observado y esperado. Distinguir defecto actual de cambio intencional #1083.

**Límite** — Solo pruebas aisladas y evidencias. Ningún código de aplicación.

**Rutas a revisar** — [primera_visita.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/primera_visita.html) / [seguimiento.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/seguimiento.html) / [modules/formController.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/formController.js) / [scripts/script_primera_visita.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_primera_visita.js) / [scripts/script_seguimiento.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_seguimiento.js), [modules/scoreCalculators.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/scoreCalculators.js), [modules/reumaBorrador.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reumaBorrador.js), [modules/exportManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/exportManager.js) / [modules/reuma_export_boundary.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_export_boundary.js) / [modules/reuma_legacy_export_adapter.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_legacy_export_adapter.js), [modules/dataManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/dataManager.js) / [scripts/script_dashboard.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_dashboard.js) / [scripts/script_estadisticas.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_estadisticas.js), [modules/pharmacyRequest.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/pharmacyRequest.js).

**Pruebas** — [`reuma_act_contract_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_act_contract_check.mjs) · [`reuma_export_acceptance_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_acceptance_check.mjs) · [`reuma_export_boundary_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_boundary_check.mjs) · [`reuma_cero_real_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_cero_real_browser_check.mjs) · [`reuma_limites_actividad_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_limites_actividad_browser_check.mjs) · [`reuma_actividad_denominador_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_actividad_denominador_browser_check.mjs) · [`reuma_export_recolectores_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_recolectores_browser_check.mjs) · [`reuma_export_boundary_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_boundary_browser_check.mjs) · [`reuma_nota_txt_estructura_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_nota_txt_estructura_browser_check.mjs). Añadir los casos específicos indicados. Las pruebas existentes no garantizan por sí solas su cobertura.

**Condiciones** — Se aplican íntegramente las reglas comunes de base, preflight, reversión, Git y reporte.

### REU-01 · Impedir SDI parcial en lupus

**Dependencia** — REU-00. **Casos** — QA01.

Proteger cálculo y consumidores de SDI. Conservar los subtotales capturados.

**Se acepta cuando** — Una respuesta aislada ya no genera resultado final. Un total antiguo sin desglose se muestra como histórico sin certificar.

**Límite** — Sin reconstrucción de ítems ni rediseño de la escala.

**Rutas a revisar** — [primera_visita.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/primera_visita.html) / [seguimiento.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/seguimiento.html) / [modules/formController.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/formController.js) / [scripts/script_primera_visita.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_primera_visita.js) / [scripts/script_seguimiento.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_seguimiento.js), [modules/scoreCalculators.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/scoreCalculators.js), [modules/exportManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/exportManager.js) / [modules/reuma_export_boundary.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_export_boundary.js) / [modules/reuma_legacy_export_adapter.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_legacy_export_adapter.js), [modules/dataManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/dataManager.js) / [scripts/script_dashboard.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_dashboard.js) / [scripts/script_estadisticas.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_estadisticas.js), [modules/pharmacyRequest.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/pharmacyRequest.js).

**Pruebas** — [`reuma_cero_real_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_cero_real_browser_check.mjs) · [`reuma_limites_actividad_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_limites_actividad_browser_check.mjs) · [`reuma_actividad_denominador_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_actividad_denominador_browser_check.mjs) · [`reuma_export_recolectores_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_recolectores_browser_check.mjs) · [`reuma_export_boundary_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_boundary_browser_check.mjs) · [`reuma_nota_txt_estructura_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_nota_txt_estructura_browser_check.mjs). Añadir los casos específicos indicados. Las pruebas existentes no garantizan por sí solas su cobertura.

**Condiciones** — Se aplican íntegramente las reglas comunes de base, preflight, reversión, Git y reporte.

### REU-02 · Proteger ESSDAI en Sjögren

**Dependencia** — REU-01. **Casos** — QA02, 05, 09.

Distinguir completitud y validez. Restringir niveles por dominio en captura y cálculo tras cotejo de la versión.

**Se acepta cuando** — Un nivel inválido o ausente no produce total. Preservar el 0 real y el ESSPRI independiente.

**Límite** — No recalcular ni corregir libros históricos.

**Rutas a revisar** — [primera_visita.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/primera_visita.html) / [seguimiento.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/seguimiento.html) / [modules/formController.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/formController.js) / [scripts/script_primera_visita.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_primera_visita.js) / [scripts/script_seguimiento.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_seguimiento.js), [modules/scoreCalculators.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/scoreCalculators.js), [modules/exportManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/exportManager.js) / [modules/reuma_export_boundary.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_export_boundary.js) / [modules/reuma_legacy_export_adapter.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_legacy_export_adapter.js), [modules/dataManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/dataManager.js) / [scripts/script_dashboard.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_dashboard.js) / [scripts/script_estadisticas.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_estadisticas.js), [modules/pharmacyRequest.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/pharmacyRequest.js).

**Pruebas** — [`reuma_cero_real_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_cero_real_browser_check.mjs) · [`reuma_limites_actividad_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_limites_actividad_browser_check.mjs) · [`reuma_actividad_denominador_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_actividad_denominador_browser_check.mjs) · [`reuma_export_recolectores_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_recolectores_browser_check.mjs) · [`reuma_export_boundary_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_boundary_browser_check.mjs) · [`reuma_nota_txt_estructura_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_nota_txt_estructura_browser_check.mjs). Añadir los casos específicos indicados. Las pruebas existentes no garantizan por sí solas su cobertura.

**Condiciones** — Se aplican íntegramente las reglas comunes de base, preflight, reversión, Git y reporte.

### REU-03 · Distinguir ausente y sin revisar

**Dependencia** — REU-02. **Casos** — QA03.

Dar estados explícitos a manifestaciones en ambas enfermedades. Corregir el valor por defecto en el recolector y en la salida.

**Se acepta cuando** — Cambiar solo lo pulsado. Sin tocar el bloque no se emiten veinte negativos entre ambas enfermedades.

**Límite** — No aplicar esta lógica automáticamente a escalas ni al prebiológico.

**Rutas a revisar** — [primera_visita.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/primera_visita.html) / [seguimiento.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/seguimiento.html) / [modules/formController.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/formController.js) / [scripts/script_primera_visita.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_primera_visita.js) / [scripts/script_seguimiento.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_seguimiento.js), [modules/reumaBorrador.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reumaBorrador.js), [modules/exportManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/exportManager.js) / [modules/reuma_export_boundary.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_export_boundary.js) / [modules/reuma_legacy_export_adapter.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_legacy_export_adapter.js), [modules/dataManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/dataManager.js) / [scripts/script_dashboard.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_dashboard.js) / [scripts/script_estadisticas.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_estadisticas.js), [modules/pharmacyRequest.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/pharmacyRequest.js).

**Pruebas** — [`reuma_export_recolectores_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_recolectores_browser_check.mjs) · [`reuma_export_boundary_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_boundary_browser_check.mjs) · [`reuma_nota_txt_estructura_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_nota_txt_estructura_browser_check.mjs) · [`reuma_codigo_cie10_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_codigo_cie10_browser_check.mjs) · [`reuma_borrador_f5_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_borrador_f5_browser_check.mjs) · [`reuma_seguimiento_nuevo_paciente_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_seguimiento_nuevo_paciente_browser_check.mjs). Añadir los casos específicos indicados. Las pruebas existentes no garantizan por sí solas su cobertura.

**Condiciones** — Se aplican íntegramente las reglas comunes de base, preflight, reversión, Git y reporte.

### REU-04 · Retirar los detalles del brote inactivo

**Dependencia** — REU-03. **Casos** — QA04.

Vincular tipo y detalles al estado activo del brote en las dos visitas y en la restauración.

**Se acepta cuando** — Una rectificación elimina el dato residual de todas las salidas y no borra el episodio anterior.

**Límite** — Sin cambios de pesos, umbrales o estructura física.

**Rutas a revisar** — [primera_visita.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/primera_visita.html) / [seguimiento.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/seguimiento.html) / [modules/formController.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/formController.js) / [scripts/script_primera_visita.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_primera_visita.js) / [scripts/script_seguimiento.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_seguimiento.js), [modules/reumaBorrador.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reumaBorrador.js), [modules/exportManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/exportManager.js) / [modules/reuma_export_boundary.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_export_boundary.js) / [modules/reuma_legacy_export_adapter.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_legacy_export_adapter.js), [modules/pharmacyRequest.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/pharmacyRequest.js).

**Pruebas** — [`reuma_codigo_cie10_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_codigo_cie10_browser_check.mjs) · [`reuma_borrador_f5_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_borrador_f5_browser_check.mjs) · [`reuma_seguimiento_nuevo_paciente_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_seguimiento_nuevo_paciente_browser_check.mjs) · [`reuma_export_recolectores_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_recolectores_browser_check.mjs) · [`reuma_export_boundary_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_boundary_browser_check.mjs) · [`reuma_nota_txt_estructura_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_nota_txt_estructura_browser_check.mjs). Añadir los casos específicos indicados. Las pruebas existentes no garantizan por sí solas su cobertura.

**Condiciones** — Se aplican íntegramente las reglas comunes de base, preflight, reversión, Git y reporte.

### REU-05 · Resolver duplicidades en las salidas vigentes

**Dependencia** — REU-04. **Casos** — QA06–07.

Identificar medidas generales y específicas. Proteger el resultado único y los conflictos de PCR, VSG, ANA, FR, dolor y fatiga.

**Se acepta cuando** — TXT, fila y FH no discrepan por un alias. Las mediciones no equivalentes se identifican. Marcar los conflictos sin ocultar el original.

**Límite** — No fusionar por similitud ni cambiar la PCR ya resuelta de AR, APs y EspA.

**Rutas a revisar** — [primera_visita.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/primera_visita.html) / [seguimiento.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/seguimiento.html) / [modules/formController.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/formController.js) / [scripts/script_primera_visita.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_primera_visita.js) / [scripts/script_seguimiento.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_seguimiento.js), [modules/exportManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/exportManager.js) / [modules/reuma_export_boundary.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_export_boundary.js) / [modules/reuma_legacy_export_adapter.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_legacy_export_adapter.js), [modules/dataManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/dataManager.js) / [scripts/script_dashboard.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_dashboard.js) / [scripts/script_estadisticas.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_estadisticas.js), [modules/pharmacyRequest.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/pharmacyRequest.js).

**Pruebas** — [`reuma_pcr_units_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_pcr_units_check.mjs) · [`reuma_pcr_units_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_pcr_units_browser_check.mjs) · [`reuma_lipidos_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_lipidos_browser_check.mjs) · [`reuma_export_recolectores_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_recolectores_browser_check.mjs) · [`reuma_export_boundary_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_boundary_browser_check.mjs) · [`reuma_nota_txt_estructura_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_nota_txt_estructura_browser_check.mjs). Añadir los casos específicos indicados. Las pruebas existentes no garantizan por sí solas su cobertura.

**Condiciones** — Se aplican íntegramente las reglas comunes de base, preflight, reversión, Git y reporte.

### REU-06 · Probar el contrato de ida y vuelta

**Dependencia** — REU-05. **Casos** — QA10–14, 18.

Versionar el diccionario lógico y las capacidades del adaptador. Alinear con la decisión de 646. Probar la escritura y la lectura antes de abrir campos nuevos.

**Se acepta cuando** — Cada dato tiene clave, tipo, ausencia, unidad, visita y destino. El libro no representable se detecta antes de copiar.

**Límite** — Sin migración masiva ni cambio simultáneo de los formularios.

**Rutas a revisar** — [modules/reuma_act_contract.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_act_contract.js), [modules/exportManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/exportManager.js) / [modules/reuma_export_boundary.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_export_boundary.js) / [modules/reuma_legacy_export_adapter.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_legacy_export_adapter.js), [modules/dataManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/dataManager.js) / [scripts/script_dashboard.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_dashboard.js) / [scripts/script_estadisticas.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_estadisticas.js).

**Pruebas** — [`reuma_act_contract_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_act_contract_check.mjs) · [`reuma_export_acceptance_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_acceptance_check.mjs) · [`reuma_export_boundary_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_boundary_check.mjs) · [`reuma_legacy_export_adapter_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_legacy_export_adapter_check.mjs) · [`reuma_read_acceptance_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_read_acceptance_check.mjs) · [`reuma_read_vertical_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_read_vertical_browser_check.mjs). Añadir los casos específicos indicados. Las pruebas existentes no garantizan por sí solas su cobertura.

**Condiciones** — Se aplican íntegramente las reglas comunes de base, preflight, reversión, Git y reporte.

### REU-07 · Consolidar cabecera y diagnósticos

**Dependencia** — REU-06. **Casos** — QA10, 18.

Mantener la entrada común. Estructurar secundario, situación y biomarcadores. Preservar los literales previos.

**Se acepta cuando** — Diez rutas con primario y código correctos. La situación no cambia la patología y un secundario no abre otra visita.

**Límite** — No modificar la tabla de CIE-10 ni la configuración de centros.

**Rutas a revisar** — [primera_visita.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/primera_visita.html) / [seguimiento.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/seguimiento.html) / [modules/formController.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/formController.js) / [scripts/script_primera_visita.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_primera_visita.js) / [scripts/script_seguimiento.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_seguimiento.js), [scripts/farmacia_codigos_patologia.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/farmacia_codigos_patologia.js) / [modules/centroConfig.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/centroConfig.js), [modules/reumaBorrador.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reumaBorrador.js), [modules/exportManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/exportManager.js) / [modules/reuma_export_boundary.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_export_boundary.js) / [modules/reuma_legacy_export_adapter.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_legacy_export_adapter.js).

**Pruebas** — [`reuma_codigo_cie10_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_codigo_cie10_browser_check.mjs) · [`reuma_borrador_f5_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_borrador_f5_browser_check.mjs) · [`reuma_seguimiento_nuevo_paciente_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_seguimiento_nuevo_paciente_browser_check.mjs) · [`reuma_export_recolectores_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_recolectores_browser_check.mjs) · [`reuma_export_boundary_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_boundary_browser_check.mjs) · [`reuma_nota_txt_estructura_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_nota_txt_estructura_browser_check.mjs). Añadir los casos específicos indicados. Las pruebas existentes no garantizan por sí solas su cobertura.

**Condiciones** — Se aplican íntegramente las reglas comunes de base, preflight, reversión, Git y reporte.

### REU-08 · Incorporar analítica manual compartida

**Dependencia** — REU-07. **Casos** — QA07, 11–13.

Unificar captura, fecha y unidad. Implementar hemograma, lípidos, riñón y orina y su lectura. Activar solo variables con ida y vuelta.

**Se acepta cuando** — Se recuperan las variables aprobadas y sus estados. No se reutiliza el estado prebiológico como resultado.

**Límite** — Sin PDF, pegado de informes, OCR o nuevas pruebas no aprobadas.

**Rutas a revisar** — [primera_visita.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/primera_visita.html) / [seguimiento.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/seguimiento.html) / [modules/formController.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/formController.js) / [scripts/script_primera_visita.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_primera_visita.js) / [scripts/script_seguimiento.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_seguimiento.js), [modules/reumaBorrador.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reumaBorrador.js), [modules/reuma_act_contract.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_act_contract.js), [modules/exportManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/exportManager.js) / [modules/reuma_export_boundary.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_export_boundary.js) / [modules/reuma_legacy_export_adapter.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_legacy_export_adapter.js), [modules/dataManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/dataManager.js) / [scripts/script_dashboard.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_dashboard.js) / [scripts/script_estadisticas.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_estadisticas.js), [modules/pharmacyRequest.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/pharmacyRequest.js).

**Pruebas** — [`reuma_pcr_units_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_pcr_units_check.mjs) · [`reuma_pcr_units_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_pcr_units_browser_check.mjs) · [`reuma_lipidos_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_lipidos_browser_check.mjs) · [`reuma_legacy_export_adapter_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_legacy_export_adapter_check.mjs) · [`reuma_read_acceptance_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_read_acceptance_check.mjs) · [`reuma_read_vertical_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_read_vertical_browser_check.mjs). Añadir los casos específicos indicados. Las pruebas existentes no garantizan por sí solas su cobertura.

**Condiciones** — Se aplican íntegramente las reglas comunes de base, preflight, reversión, Git y reporte.

### REU-09 · Integrar el tratamiento nativo

**Dependencia** — REU-08. **Casos** — QA15–16.

Usar el flujo existente en ambos formularios. Proteger la decisión activa, los previos y los estados. Acordar límites con R03 y el nuevo libro.

**Se acepta cuando** — Mismas familias y controles en cinco patologías. Aviso ante pérdida de línea y separación de propuesta y validación.

**Límite** — Sin nueva ficha, cambios de catálogo ni modificación de la política de sustitución.

**Rutas a revisar** — [primera_visita.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/primera_visita.html) / [seguimiento.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/seguimiento.html) / [modules/formController.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/formController.js) / [scripts/script_primera_visita.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_primera_visita.js) / [scripts/script_seguimiento.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_seguimiento.js), [modules/drugAutocomplete.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/drugAutocomplete.js) / [modules/buscadorFarmacos.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/buscadorFarmacos.js) / [scripts/farmacia_pautas_catalog.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/farmacia_pautas_catalog.js) / [modules/prebiologicManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/prebiologicManager.js), [modules/reumaBorrador.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reumaBorrador.js), [modules/exportManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/exportManager.js) / [modules/reuma_export_boundary.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_export_boundary.js) / [modules/reuma_legacy_export_adapter.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_legacy_export_adapter.js), [modules/pharmacyRequest.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/pharmacyRequest.js).

**Pruebas** — [`reuma_previos_via_pauta_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_previos_via_pauta_browser_check.mjs) · [`reuma_treatment_pauta_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_treatment_pauta_browser_check.mjs) · [`reuma_via_induccion_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_via_induccion_browser_check.mjs) · [`reuma_prebiologic_states_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_prebiologic_states_browser_check.mjs) · [`reuma_fh_request_pauta_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_fh_request_pauta_check.mjs) · [`reuma_codigo_cie10_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_codigo_cie10_browser_check.mjs) · [`reuma_borrador_f5_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_borrador_f5_browser_check.mjs) · [`reuma_seguimiento_nuevo_paciente_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_seguimiento_nuevo_paciente_browser_check.mjs). Añadir los casos específicos indicados. Las pruebas existentes no garantizan por sí solas su cobertura.

**Condiciones** — Se aplican íntegramente las reglas comunes de base, preflight, reversión, Git y reporte.

### REU-10 · Organizar la primera visita de LES

**Dependencia** — REU-09. **Casos** — QA01, 03–04, 06, 14.

Distribuir historia, impacto, órgano, pruebas, brote, daño, plan y cierre. Incorporar controles estructurados con sus claves.

**Se acepta cuando** — Quedan separados antecedente y hoy. Una nueva consulta en el servicio puede corresponder a LES ya conocido.

**Límite** — No trasladar el mapa abreviado de la maqueta ni inventar reglas de índice.

**Rutas a revisar** — [primera_visita.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/primera_visita.html) / [seguimiento.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/seguimiento.html) / [modules/formController.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/formController.js) / [scripts/script_primera_visita.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_primera_visita.js) / [scripts/script_seguimiento.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_seguimiento.js), [modules/reumaBorrador.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reumaBorrador.js), [modules/reuma_act_contract.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_act_contract.js), [modules/exportManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/exportManager.js) / [modules/reuma_export_boundary.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_export_boundary.js) / [modules/reuma_legacy_export_adapter.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_legacy_export_adapter.js).

**Pruebas** — [`reuma_codigo_cie10_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_codigo_cie10_browser_check.mjs) · [`reuma_borrador_f5_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_borrador_f5_browser_check.mjs) · [`reuma_seguimiento_nuevo_paciente_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_seguimiento_nuevo_paciente_browser_check.mjs) · [`reuma_export_recolectores_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_recolectores_browser_check.mjs) · [`reuma_export_boundary_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_boundary_browser_check.mjs) · [`reuma_nota_txt_estructura_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_nota_txt_estructura_browser_check.mjs). Añadir los casos específicos indicados. Las pruebas existentes no garantizan por sí solas su cobertura.

**Condiciones** — Se aplican íntegramente las reglas comunes de base, preflight, reversión, Git y reporte.

### REU-11 · Cerrar el seguimiento de LES

**Dependencia** — REU-10. **Casos** — QA01, 04, 08, 17.

Registrar intervalo y evolución con referencia fechada. Mantener el daño con fecha propia. Contrastar Q19.

**Se acepta cuando** — Brote resuelto entre actos no implica brote actual. El SDI previo no se registra como nuevo.

**Límite** — La sustitución de la regla #1083 requiere la decisión clínica y una WO de regla específica.

**Rutas a revisar** — [primera_visita.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/primera_visita.html) / [seguimiento.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/seguimiento.html) / [modules/formController.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/formController.js) / [scripts/script_primera_visita.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_primera_visita.js) / [scripts/script_seguimiento.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_seguimiento.js), [modules/reumaBorrador.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reumaBorrador.js), [modules/reuma_act_contract.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_act_contract.js), [modules/exportManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/exportManager.js) / [modules/reuma_export_boundary.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_export_boundary.js) / [modules/reuma_legacy_export_adapter.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_legacy_export_adapter.js), [modules/dataManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/dataManager.js) / [scripts/script_dashboard.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_dashboard.js) / [scripts/script_estadisticas.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_estadisticas.js).

**Pruebas** — [`reuma_legacy_export_adapter_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_legacy_export_adapter_check.mjs) · [`reuma_read_acceptance_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_read_acceptance_check.mjs) · [`reuma_read_vertical_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_read_vertical_browser_check.mjs) · [`reuma_cero_real_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_cero_real_browser_check.mjs) · [`reuma_limites_actividad_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_limites_actividad_browser_check.mjs) · [`reuma_actividad_denominador_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_actividad_denominador_browser_check.mjs). Añadir los casos específicos indicados. Las pruebas existentes no garantizan por sí solas su cobertura.

**Condiciones** — Se aplican íntegramente las reglas comunes de base, preflight, reversión, Git y reporte.

### REU-11A · Regla por ítem del SLEDAI-2K

**Dependencia** — REU-11 y decisión de Q19 que sustituya de forma expresa la interpretación de #1083. Pendiente de esa decisión, se puede avanzar en Sjögren. **Caso** — QA08.

Permitir confirmar como ausentes los ítems restantes tras revisión, sin convertir una selección positiva en negativos implícitos. Proteger estados pendientes y mantener la vía expresa de ausencia de actividad.

**Se acepta cuando** — Los 24 ítems y el total coinciden en ambas visitas, borrador, nota, fila, lectura, panel y solicitud. Se preserva el comportamiento de los libros anteriores por versión. Si la regla sigue pendiente, la nueva versión del instrumento no se habilita.

**Límite** — Sin cambios de pesos, umbrales, preguntas ni recalculado retrospectivo.

**Rutas a revisar** — [primera_visita.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/primera_visita.html) / [seguimiento.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/seguimiento.html) / [modules/formController.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/formController.js) / [scripts/script_primera_visita.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_primera_visita.js) / [scripts/script_seguimiento.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_seguimiento.js), [modules/scoreCalculators.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/scoreCalculators.js), [modules/reumaBorrador.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reumaBorrador.js), [modules/exportManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/exportManager.js) / [modules/reuma_export_boundary.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_export_boundary.js) / [modules/reuma_legacy_export_adapter.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_legacy_export_adapter.js), [modules/dataManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/dataManager.js) / [scripts/script_dashboard.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_dashboard.js) / [scripts/script_estadisticas.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_estadisticas.js), [modules/pharmacyRequest.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/pharmacyRequest.js).

**Pruebas** — [`reuma_cero_real_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_cero_real_browser_check.mjs) · [`reuma_limites_actividad_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_limites_actividad_browser_check.mjs) · [`reuma_actividad_denominador_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_actividad_denominador_browser_check.mjs) · [`reuma_export_recolectores_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_recolectores_browser_check.mjs) · [`reuma_export_boundary_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_boundary_browser_check.mjs) · [`reuma_nota_txt_estructura_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_nota_txt_estructura_browser_check.mjs). Revisar específicamente la expectativa de los no marcados.

**Condiciones** — Se aplican íntegramente las reglas comunes de base, preflight, reversión, Git y reporte.

### REU-12 · Organizar la primera visita de Sjögren

**Dependencia** — REU-11. **Casos** — QA02–03, 05, 09, 14.

Separar síntomas, sistemas, actividad y pruebas por ojo y método. Mantener una sola línea farmacológica por tratamiento documentado.

**Se acepta cuando** — Se recuperan las tres respuestas, cada dominio y cada resultado ocular. La finalidad no asigna automáticamente un medicamento.

**Límite** — Sin clasificación diagnóstica automática ni migración inferida de las cuatro columnas antiguas.

**Rutas a revisar** — [primera_visita.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/primera_visita.html) / [seguimiento.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/seguimiento.html) / [modules/formController.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/formController.js) / [scripts/script_primera_visita.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_primera_visita.js) / [scripts/script_seguimiento.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_seguimiento.js), [modules/reumaBorrador.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reumaBorrador.js), [modules/reuma_act_contract.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_act_contract.js), [modules/exportManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/exportManager.js) / [modules/reuma_export_boundary.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_export_boundary.js) / [modules/reuma_legacy_export_adapter.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_legacy_export_adapter.js).

**Pruebas** — [`reuma_codigo_cie10_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_codigo_cie10_browser_check.mjs) · [`reuma_borrador_f5_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_borrador_f5_browser_check.mjs) · [`reuma_seguimiento_nuevo_paciente_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_seguimiento_nuevo_paciente_browser_check.mjs) · [`reuma_cero_real_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_cero_real_browser_check.mjs) · [`reuma_limites_actividad_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_limites_actividad_browser_check.mjs) · [`reuma_actividad_denominador_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_actividad_denominador_browser_check.mjs). Añadir los casos específicos indicados. Las pruebas existentes no garantizan por sí solas su cobertura.

**Condiciones** — Se aplican íntegramente las reglas comunes de base, preflight, reversión, Git y reporte.

### REU-13 · Cerrar el seguimiento de Sjögren

**Dependencia** — REU-12. **Casos** — QA02, 05, 09, 17.

Recoger cambios, actuación, cuidados y coordinación. Contrastar Q20. Mostrar referencias diferenciadas de síntomas y actividad.

**Se acepta cuando** — Una nueva visita no arrastra respuestas antiguas. Las pruebas conservan fecha y lado y quedan pendientes si no se realizan.

**Límite** — Sin cálculo automático de riesgo de linfoma ni generación de derivaciones.

**Rutas a revisar** — [primera_visita.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/primera_visita.html) / [seguimiento.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/seguimiento.html) / [modules/formController.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/formController.js) / [scripts/script_primera_visita.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_primera_visita.js) / [scripts/script_seguimiento.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_seguimiento.js), [modules/reumaBorrador.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reumaBorrador.js), [modules/reuma_act_contract.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_act_contract.js), [modules/exportManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/exportManager.js) / [modules/reuma_export_boundary.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_export_boundary.js) / [modules/reuma_legacy_export_adapter.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_legacy_export_adapter.js), [modules/dataManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/dataManager.js) / [scripts/script_dashboard.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_dashboard.js) / [scripts/script_estadisticas.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_estadisticas.js).

**Pruebas** — [`reuma_legacy_export_adapter_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_legacy_export_adapter_check.mjs) · [`reuma_read_acceptance_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_read_acceptance_check.mjs) · [`reuma_read_vertical_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_read_vertical_browser_check.mjs) · [`reuma_cero_real_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_cero_real_browser_check.mjs) · [`reuma_limites_actividad_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_limites_actividad_browser_check.mjs) · [`reuma_actividad_denominador_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_actividad_denominador_browser_check.mjs). Añadir los casos específicos indicados. Las pruebas existentes no garantizan por sí solas su cobertura.

**Condiciones** — Se aplican íntegramente las reglas comunes de base, preflight, reversión, Git y reporte.

### REU-14 · Comprobar la continuidad longitudinal

**Dependencia** — REU-13. **Casos** — QA11–14, 17–18.

Relacionar el dato con la muestra y el acto, distinguir último válido y actual, conservar cobertura y concordancia con cada destino.

**Se acepta cuando** — Panel, filtros, estadísticas y solicitud respetan unidades, versión y respuestas. Se conservan las series existentes de las otras patologías.

**Límite** — Sin dashboard nuevo ni ampliación del circuito de Farmacia.

**Rutas a revisar** — [modules/dataManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/dataManager.js) / [scripts/script_dashboard.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_dashboard.js) / [scripts/script_estadisticas.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_estadisticas.js), [modules/exportManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/exportManager.js) / [modules/reuma_export_boundary.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_export_boundary.js) / [modules/reuma_legacy_export_adapter.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_legacy_export_adapter.js), [modules/pharmacyRequest.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/pharmacyRequest.js).

**Pruebas** — [`reuma_legacy_export_adapter_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_legacy_export_adapter_check.mjs) · [`reuma_read_acceptance_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_read_acceptance_check.mjs) · [`reuma_read_vertical_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_read_vertical_browser_check.mjs) · [`reuma_seguimiento_read_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_seguimiento_read_browser_check.mjs) · [`reuma_estadisticas_read_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_estadisticas_read_browser_check.mjs) · [`reuma_export_generador_unico_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_generador_unico_check.mjs) · [`reuma_pcr_units_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_pcr_units_check.mjs) · [`reuma_pcr_units_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_pcr_units_browser_check.mjs) · [`reuma_lipidos_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_lipidos_browser_check.mjs). Añadir los casos específicos indicados. Las pruebas existentes no garantizan por sí solas su cobertura.

**Condiciones** — Se aplican íntegramente las reglas comunes de base, preflight, reversión, Git y reporte.

### REU-15 · Ejecutar la regresión integrada

**Dependencia** — REU-14. **Casos** — QA01–19.

Validar los diez recorridos, el libro en escritorio, el retorno a seguimiento y las salidas. Registrar los casos que no pudieron probarse.

**Se acepta cuando** — Matriz con evidencia por recorrido y destino. Los defectos nuevos se corrigen por separado y se vuelve a probar el caso.

**Límite** — Solo QA y evidencia sintética. Sin publicación ni aceptación clínica implícita.

**Rutas a revisar** — [primera_visita.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/primera_visita.html) / [seguimiento.html](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/seguimiento.html) / [modules/formController.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/formController.js) / [scripts/script_primera_visita.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_primera_visita.js) / [scripts/script_seguimiento.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_seguimiento.js), [modules/reumaBorrador.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reumaBorrador.js), [modules/reuma_act_contract.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_act_contract.js), [modules/exportManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/exportManager.js) / [modules/reuma_export_boundary.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_export_boundary.js) / [modules/reuma_legacy_export_adapter.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/reuma_legacy_export_adapter.js), [modules/scoreCalculators.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/scoreCalculators.js), [modules/dataManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/dataManager.js) / [scripts/script_dashboard.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_dashboard.js) / [scripts/script_estadisticas.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_estadisticas.js), [modules/pharmacyRequest.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/pharmacyRequest.js), [modules/drugAutocomplete.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/drugAutocomplete.js) / [modules/buscadorFarmacos.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/buscadorFarmacos.js) / [scripts/farmacia_pautas_catalog.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/farmacia_pautas_catalog.js) / [modules/prebiologicManager.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/prebiologicManager.js), [scripts/farmacia_codigos_patologia.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/farmacia_codigos_patologia.js) / [modules/centroConfig.js](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/centroConfig.js).

**Pruebas** — [`reuma_act_contract_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_act_contract_check.mjs) · [`reuma_export_acceptance_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_acceptance_check.mjs) · [`reuma_export_boundary_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_boundary_check.mjs) · [`reuma_cero_real_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_cero_real_browser_check.mjs) · [`reuma_limites_actividad_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_limites_actividad_browser_check.mjs) · [`reuma_actividad_denominador_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_actividad_denominador_browser_check.mjs) · [`reuma_export_recolectores_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_recolectores_browser_check.mjs) · [`reuma_export_boundary_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_boundary_browser_check.mjs) · [`reuma_nota_txt_estructura_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_nota_txt_estructura_browser_check.mjs) · [`reuma_legacy_export_adapter_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_legacy_export_adapter_check.mjs) · [`reuma_read_acceptance_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_read_acceptance_check.mjs) · [`reuma_read_vertical_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_read_vertical_browser_check.mjs) · [`reuma_codigo_cie10_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_codigo_cie10_browser_check.mjs) · [`reuma_borrador_f5_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_borrador_f5_browser_check.mjs) · [`reuma_seguimiento_nuevo_paciente_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_seguimiento_nuevo_paciente_browser_check.mjs) · [`reuma_pcr_units_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_pcr_units_check.mjs) · [`reuma_pcr_units_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_pcr_units_browser_check.mjs) · [`reuma_lipidos_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_lipidos_browser_check.mjs) · [`reuma_previos_via_pauta_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_previos_via_pauta_browser_check.mjs) · [`reuma_treatment_pauta_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_treatment_pauta_browser_check.mjs) · [`reuma_via_induccion_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_via_induccion_browser_check.mjs) · [`reuma_prebiologic_states_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_prebiologic_states_browser_check.mjs) · [`reuma_fh_request_pauta_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_fh_request_pauta_check.mjs) · [`reuma_seguimiento_read_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_seguimiento_read_browser_check.mjs) · [`reuma_estadisticas_read_browser_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_estadisticas_read_browser_check.mjs) · [`reuma_export_generador_unico_check.mjs`](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_export_generador_unico_check.mjs). Añadir los casos específicos indicados. Las pruebas existentes no garantizan por sí solas su cobertura.

**Condiciones** — Se aplican íntegramente las reglas comunes de base, preflight, reversión, Git y reporte.

### REU-16 · Reconciliar documentación y preparar la entrega

**Dependencia** — REU-15. **Casos** — QA01–19.

Proponer actualización de índice, estado, contrato y decisiones, enlazando evidencia y limitaciones.

**Se acepta cuando** — Distinguir corregido local, probado, integrado, publicado y aceptado para piloto. Identificar lo no validado.

**Límite** — Solo documentación tras autorización de rutas. Ningún merge o despliegue.

**Rutas a revisar** — [docs/INDEX.md](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/docs/INDEX.md) / [docs/ops/WORK_ORDER_STATUS.md](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/docs/ops/WORK_ORDER_STATUS.md) / [docs/DECISIONES.md](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/docs/DECISIONES.md) / [docs/PREGUNTAS_ABIERTAS.md](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/docs/PREGUNTAS_ABIERTAS.md) / [docs/CONTRATO_DATOS_REUMA_V2.md](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/docs/CONTRATO_DATOS_REUMA_V2.md) / [docs/ORDEN_COLUMNAS_EXCEL_REUMA_V2.md](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/docs/ORDEN_COLUMNAS_EXCEL_REUMA_V2.md).

**Pruebas** — Revisar referencias, estados y coherencia documental frente a las evidencias de REU-15. Añadir los casos específicos indicados. Las pruebas existentes no garantizan por sí solas su cobertura.

**Condiciones** — Se aplican íntegramente las reglas comunes de base, preflight, reversión, Git y reporte.

## Pruebas de aceptación

**Plan de verificación, sin pruebas nuevas de la aplicación en esta entrega.** P significa primera visita y S seguimiento. Los resultados de la tercera columna son condiciones de aceptación futuras. Repetir los casos propios en las dos visitas y los transversales en las diez combinaciones.

| Caso | Preparación y acción | Resultado exigido |
| --- | --- | --- |
| QA01 · Índice de daño incompleto | LES · P y S. Documentar únicamente ocular 1 y guardar. Después valorar todos los dominios según la versión vigente. | Un dominio se conserva en 427. Los once restantes no se imputan. Sin total parcial en 368, TXT, FH, panel o estadísticas. Verificar el cero válido con un caso completo de referencia. |
| QA02 · ESSDAI incompleto | Sjögren · P y S. Constitucional bajo y once sin respuesta. Probar después todos a cero de forma expresa. | 480 conserva 1. 481–491 sin respuesta. 443 vacío en el parcial. Con los doce ceros válidos se conserva 0. No se clasifica la suma parcial. |
| QA03 · Manifestaciones | Ambas patologías y visitas. No abrir el bloque. Después marcar un presente, un ausente y dejar el resto intacto. | Diez ND en las posiciones de estado de la primera prueba. Un SI, un NO y ocho ND en la segunda. Sin falsos negativos en FH. Fuera de patología se respeta NA. |
| QA04 · Brote retirado | LES · P y S. Registrar un brote previo y uno actual con detalle. Retirar el actual y recargar. | 370 conserva la decisión, 371 sin detalle activo. Ni nota, ni fila, ni solicitud ni F5 recuperan el tipo retirado. El episodio previo permanece. |
| QA05 · Nivel imposible | Sjögren · P y S. Revisar opciones de cada dominio. Leer un histórico sintético constitucional 3 y probar central moderado. | No se ofrece el nivel imposible. No se puntúa el histórico inválido ni se reescribe. Central moderado conserva 2. El validador protege además la lectura. |
| QA06 · Dolor y fatiga | Ambas visitas. Dolor general 7 y específico 2. Repetir con solo el general. Sjögren con fatiga ESSPRI 3 y EVA 8. | No desaparece la única respuesta válida. No se elige una de dos mediciones distintas por precedencia técnica. Presentar etiquetas, fechas y conflictos según definición. |
| QA07 · PCR y VSG repetidas | Probar PCR general 2 mg/dL y específica 7 mg/L, VSG 13 y 29. Repetir con solo las generales y con unidad ausente. | Resolver por muestra o conservar la discrepancia. No trasladar una unidad entre valores. Verificar TXT, fila y solicitud con los datos que corresponden. |
| QA08 · SLEDAI-2K | LES · Sin respuesta, solo artritis, un pendiente, confirmación del resto y acción «Sin actividad». | Registrar primero el comportamiento de #1083. Tras la decisión formal, un positivo no crea 23 negativos. Respetar pendientes, cero explícito y exclusividad. |
| QA09 · ESSPRI | Sjögren · Sequedad 6, fatiga 3 y dolor vacío. Completar dolor 0 y retirarlo. | Con dos respuestas no hay media. Con tres, 3,00 y cero individual. Retirar el cero elimina la media. Repetir en 439–442 y nota. |
| QA10 · Identidad y cabecera | Cinco patologías y dos visitas. Cambiar primario y secundario, volver al primero, dos pacientes y mismo día. | El primario controla 580, el secundario no cambia el recorrido. Estado de sospecha independiente. Sin contaminación de biomarcadores, campos ocultos o tratamientos. |
| QA11 · Muestras | Sangre y orina con distintas fechas. Dos muestras sanguíneas el mismo día. Revisar la primera en otra visita. | Fecha propia en cada resultado, sin duplicados al revisitar. Si la versión no admite varias muestras, avisa y conserva la captura antes de exportar. |
| QA12 · Unidades y límites | 2,4 mg/dL frente a 18 mg/L. Repetir sin unidad y con resultado inferior a 5. | Serie comparable de 24 y 18 mg/L. Conservar originales. Un límite o una unidad desconocida no entra como valor numérico exacto. |
| QA13 · Riñón y orina | Cambiar de 24 h a cociente y volver. Seleccionar hematuria y después sin hallazgos. | No queda el valor del método retirado. No se mezclan series ni coexisten opciones incompatibles. |
| QA14 · Ítems y lateralidad | Dos casos con igual recuento en lados opuestos y mismo total de escala con respuestas diferentes. | Se recuperan articulación, lado y atributo y cada respuesta original, incluso tras reimportar. |
| QA15 · Plan y tratamiento | Previos, plan, continuar y cambiar. Ensayar 0, 1, 3 y 4 líneas. Cambiar y volver a continuar. | Sin propuesta automática de pauta o inducción, sin confundir previo, plan y activo. Cuarta línea preservada o aviso bloqueante antes de perderla. No se exportan cambios retirados. |
| QA16 · Seguridad de la medicación | Dos registros homónimos, envase con y sin código, sustitución con dosis y vía editadas. Prebiológico vacío y analítica completa. | Conservar los identificadores conocidos y la edición según R03. Diferenciar lo que el formato no puede almacenar. No inferir OK o validación FH. |
| QA17 · Referencia longitudinal | LES con daño anterior, Sjögren con tumefacción ya resuelta y Schirmer con dos valores. Abrir seguimiento sin repetirlos. | Referencia anterior fechada. No registrar como nuevo el daño, el episodio ni los valores oculares. Cambiar el derecho no altera el izquierdo. |
| QA18 · Excel y borrador | Libro antiguo, nuevo y esquema no reconocido. Generar fila, pegar, guardar, cerrar, reabrir, cargar, abrir panel, seguimiento y estadísticas. Probar F5 y otro libro. | La versión 646 conserva número, orden y contenido admitido. Se protege ante formatos ambiguos y no se cambia de paciente al restaurar. Documentar específicamente Office. |
| QA19 · Navegación y accesibilidad | Diez rutas con consulta incompleta, teclado, 1366 y 390 px, zoom 200 %, carga con caché previa y cierre de sesión. | Controles accesibles, acciones visibles, consola revisada, borrador aislado y recursos coherentes. No usar DOM manipulado ni el prototipo como prueba de la app. |
| QA20 · Lector futuro | PDF y texto equivalentes, varias fechas, informe ajeno, escaneado, valores ambiguos, resultado editado y repetición. | Ningún dato se acepta a ciegas. Se preserva la corrección manual. Una misma muestra solo aparece una vez. Historias ajenas bloqueadas. |

### Evidencia que debe quedar en cada recorrido

| Ruta | Cabecera y código | Analítica y tratamiento | TXT y fila | Libro y relectura | Panel, estadísticas y FH |
| --- | --- | --- | --- | --- | --- |
| AR · P | Por probar | Por probar | Por probar | Por probar | Por probar |
| AR · S | Por probar | Por probar | Por probar | Por probar | Por probar |
| APs · P | Por probar | Por probar | Por probar | Por probar | Por probar |
| APs · S | Por probar | Por probar | Por probar | Por probar | Por probar |
| EspA · P | Por probar | Por probar | Por probar | Por probar | Por probar |
| EspA · S | Por probar | Por probar | Por probar | Por probar | Por probar |
| LES · P | Por probar | Por probar | Por probar | Por probar | Por probar |
| LES · S | Por probar | Por probar | Por probar | Por probar | Por probar |
| Sjögren · P | Por probar | Por probar | Por probar | Por probar | Por probar |
| Sjögren · S | Por probar | Por probar | Por probar | Por probar | Por probar |

**Cierre.** Cada casilla se convierte en «verificado», «fallo», «no ejecutado» o «no aplica» con motivo y evidencia. Una prueba de navegador no acredita el pegado real en Office. Una prueba del HTML de diseño no cumple el requisito de la app. Sin validación clínica no se presenta el resultado como piloto. QA20 de esta tabla es la prueba futura del lector, diferente de la pregunta clínica Q20 de Sjögren.

## Mapa de las 126 posiciones

**73 posiciones de LES y 53 de Sjögren.** Se ha cotejado cada nombre del exportador con el orden documental de R26.1. Cada fila remite a la orden principal. El mapa no presupone que una columna por sí sola sea suficiente para almacenar el dato futuro.

| N.º | Ruta | Cabecera vigente | Bloque | WO | Regla de implementación |
| --- | --- | --- | --- | --- | --- |
| 366 | LES | `SLEDAI` | Histórico | REU-06 | Leer el literal. No equiparar automáticamente a SLEDAI-2K. |
| 367 | LES | `SLEDAI_2K` | Actividad | REU-11A | Total de la versión activa con cobertura acreditada. |
| 368 | LES | `SLICC_SDI` | Daño | REU-01 | No emitir subtotal como total. Mantener fecha y versión. |
| 369 | LES | `Dosis_Prednisona` | Tratamiento | REU-09 | Exposición documentada en mg/día. Cero expreso y fecha. |
| 370 | LES | `Brote_Actual` | Brote | REU-04 | Presencia, intensidad y detalle coherentes. Al retirar, excluir el detalle activo. |
| 371 | LES | `Tipo_Brote` | Brote | REU-04 | Presencia, intensidad y detalle coherentes. Al retirar, excluir el detalle activo. |
| 372 | LES | `Actividad_Global_Medico` | Escalas | REU-10 | Distinguir profesional y paciente, enunciado, periodo y rango. |
| 373 | LES | `Actividad_Global_Paciente` | Escalas | REU-10 | Distinguir profesional y paciente, enunciado, periodo y rango. |
| 374 | LES | `LES_Cutaneo` | Órganos | REU-03 | Estado por sistema. Separar antecedente, presente, ausencia confirmada y sin revisión. |
| 375 | LES | `LES_Articular` | Órganos | REU-03 | Estado por sistema. Separar antecedente, presente, ausencia confirmada y sin revisión. |
| 376 | LES | `LES_Renal` | Órganos | REU-03 | Estado por sistema. Separar antecedente, presente, ausencia confirmada y sin revisión. |
| 377 | LES | `LES_Neurologico` | Órganos | REU-03 | Estado por sistema. Separar antecedente, presente, ausencia confirmada y sin revisión. |
| 378 | LES | `LES_Hematologico` | Órganos | REU-03 | Estado por sistema. Separar antecedente, presente, ausencia confirmada y sin revisión. |
| 379 | LES | `LES_Seroso` | Órganos | REU-03 | Estado por sistema. Separar antecedente, presente, ausencia confirmada y sin revisión. |
| 380 | LES | `LES_Cardiopulmonar` | Órganos | REU-03 | Estado por sistema. Separar antecedente, presente, ausencia confirmada y sin revisión. |
| 381 | LES | `LES_Vascular` | Órganos | REU-03 | Estado por sistema. Separar antecedente, presente, ausencia confirmada y sin revisión. |
| 382 | LES | `LES_Ocular` | Órganos | REU-03 | Estado por sistema. Separar antecedente, presente, ausencia confirmada y sin revisión. |
| 383 | LES | `LES_Otros` | Órganos | REU-03 | Estado por sistema. Separar antecedente, presente, ausencia confirmada y sin revisión. |
| 384 | LES | `LES_Manifestaciones_Descripcion` | Detalle | REU-10 | Guardar texto histórico. En datos nuevos enlazar sistema, manifestación y evolución. |
| 385 | LES | `ANA_LES` | Inmunología | REU-10 | Conservar el analito y la fecha. No derivar título, patrón o cantidad desde un cualitativo. |
| 386 | LES | `Anti_DNA` | Inmunología | REU-10 | Conservar el analito y la fecha. No derivar título, patrón o cantidad desde un cualitativo. |
| 387 | LES | `Anti_Sm` | Inmunología | REU-10 | Conservar el analito y la fecha. No derivar título, patrón o cantidad desde un cualitativo. |
| 388 | LES | `Anti_Ro` | Inmunología | REU-10 | Conservar el analito y la fecha. No derivar título, patrón o cantidad desde un cualitativo. |
| 389 | LES | `Anti_La` | Inmunología | REU-10 | Conservar el analito y la fecha. No derivar título, patrón o cantidad desde un cualitativo. |
| 390 | LES | `C3` | Complemento | REU-08 | Unidad y fecha independientes del rótulo. |
| 391 | LES | `C4` | Complemento | REU-08 | Unidad y fecha independientes del rótulo. |
| 392 | LES | `Proteinuria_LES` | Orina | REU-08 | Distinguir cantidad de 24 h y cociente. No interpretar texto ambiguo. |
| 393 | LES | `Sedimento_Urinario_LES` | Orina | REU-08 | Desglosar sedimento. Mantener el histórico. |
| 394 | LES | `Creatinina_LES` | Riñón | REU-08 | Vincular al resultado de la muestra con unidad. |
| 395 | LES | `PCR_LES` | Analítica | REU-05 | Conciliar con la medición general. Respetar unidades de la versión fuente. |
| 396 | LES | `VSG_LES` | Analítica | REU-05 | Conciliar con la medición general. Respetar unidades de la versión fuente. |
| 397 | LES | `Hemograma_Alteraciones_LES` | Hallazgos | REU-08 | Conservar texto histórico. Nuevas alteraciones por opción. |
| 398 | LES | `Otros_Hallazgos_Analitica_LES` | Hallazgos | REU-08 | Conservar texto histórico. Nuevas alteraciones por opción. |
| 399 | LES | `EVA_Dolor_LES` | Percepción | REU-05 | No elegir un resultado por orden de lectura. Comprobar equivalencia con EVA general. |
| 400 | LES | `EVA_Fatiga_LES` | Percepción | REU-05 | No elegir un resultado por orden de lectura. Comprobar equivalencia con EVA general. |
| 401 | LES | `EVA_Global_LES` | Percepción | REU-05 | No elegir un resultado por orden de lectura. Comprobar equivalencia con EVA general. |
| 402 | LES | `Calidad_Vida_Comentario_LES` | Impacto | REU-10 | Mantener el comentario histórico. Separar dimensiones y prioridades en entradas nuevas. |
| 403 | LES | `sledaiSeizure` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 404 | LES | `sledaiPsychosis` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 405 | LES | `sledaiOrganicBrainSyndrome` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 406 | LES | `sledaiVisualDisturbance` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 407 | LES | `sledaiCranialNerveDisorder` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 408 | LES | `sledaiLupusHeadache` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 409 | LES | `sledaiCVA` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 410 | LES | `sledaiVasculitis` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 411 | LES | `sledaiArthritis` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 412 | LES | `sledaiMyositis` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 413 | LES | `sledaiUrinaryCasts` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 414 | LES | `sledaiHematuria` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 415 | LES | `sledaiProteinuria` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 416 | LES | `sledaiPyuria` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 417 | LES | `sledaiRash` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 418 | LES | `sledaiAlopecia` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 419 | LES | `sledaiMucosalUlcers` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 420 | LES | `sledaiPleurisy` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 421 | LES | `sledaiPericarditis` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 422 | LES | `sledaiLowComplement` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 423 | LES | `sledaiIncreasedDNABinding` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 424 | LES | `sledaiFever` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 425 | LES | `sledaiThrombocytopenia` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 426 | LES | `sledaiLeukopenia` | SLEDAI-2K | REU-11A | Respuesta individual. Sin inventar negativos. Mantener la regla versionada del original. |
| 427 | LES | `sliccOcular` | SDI | REU-01 | Subtotal de dominio. No reconstruir ítems ni fechar una valoración nueva por el arrastre. |
| 428 | LES | `sliccNeuropsychiatric` | SDI | REU-01 | Subtotal de dominio. No reconstruir ítems ni fechar una valoración nueva por el arrastre. |
| 429 | LES | `sliccRenal` | SDI | REU-01 | Subtotal de dominio. No reconstruir ítems ni fechar una valoración nueva por el arrastre. |
| 430 | LES | `sliccPulmonary` | SDI | REU-01 | Subtotal de dominio. No reconstruir ítems ni fechar una valoración nueva por el arrastre. |
| 431 | LES | `sliccCardiovascular` | SDI | REU-01 | Subtotal de dominio. No reconstruir ítems ni fechar una valoración nueva por el arrastre. |
| 432 | LES | `sliccPeripheralVascular` | SDI | REU-01 | Subtotal de dominio. No reconstruir ítems ni fechar una valoración nueva por el arrastre. |
| 433 | LES | `sliccGastrointestinal` | SDI | REU-01 | Subtotal de dominio. No reconstruir ítems ni fechar una valoración nueva por el arrastre. |
| 434 | LES | `sliccMusculoskeletal` | SDI | REU-01 | Subtotal de dominio. No reconstruir ítems ni fechar una valoración nueva por el arrastre. |
| 435 | LES | `sliccSkin` | SDI | REU-01 | Subtotal de dominio. No reconstruir ítems ni fechar una valoración nueva por el arrastre. |
| 436 | LES | `sliccEndocrineDiabetes` | SDI | REU-01 | Subtotal de dominio. No reconstruir ítems ni fechar una valoración nueva por el arrastre. |
| 437 | LES | `sliccGonadal` | SDI | REU-01 | Subtotal de dominio. No reconstruir ítems ni fechar una valoración nueva por el arrastre. |
| 438 | LES | `sliccMalignancy` | SDI | REU-01 | Subtotal de dominio. No reconstruir ítems ni fechar una valoración nueva por el arrastre. |
| 439 | Sjögren | `ESSPRI_Sequedad` | ESSPRI | REU-12 | Respuesta individual con fecha y periodo. Cero no equivale a vacío. |
| 440 | Sjögren | `ESSPRI_Fatiga` | ESSPRI | REU-12 | Respuesta individual con fecha y periodo. Cero no equivale a vacío. |
| 441 | Sjögren | `ESSPRI_Dolor` | ESSPRI | REU-12 | Respuesta individual con fecha y periodo. Cero no equivale a vacío. |
| 442 | Sjögren | `ESSPRI_Result` | ESSPRI | REU-12 | Media solo con tres respuestas válidas. |
| 443 | Sjögren | `ESSDAI_Result` | ESSDAI | REU-02 | No mostrar resultado si hay un nivel inválido o sin valorar. |
| 444 | Sjögren | `EVA_Sequedad_Oral` | Sequedad | REU-12 | Separar oral y ocular. No reconstruir la sequedad global. |
| 445 | Sjögren | `EVA_Sequedad_Ocular` | Sequedad | REU-12 | Separar oral y ocular. No reconstruir la sequedad global. |
| 446 | Sjögren | `EVA_Fatiga_Sjogren` | Impacto | REU-05 | No sobrescribir ESSPRI. Diferenciar instrumento y ventana. |
| 447 | Sjögren | `EVA_Dolor_Sjogren` | Impacto | REU-05 | No sobrescribir ESSPRI. Diferenciar instrumento y ventana. |
| 448 | Sjögren | `EVA_Global_Sjogren` | Impacto | REU-05 | No sobrescribir ESSPRI. Diferenciar instrumento y ventana. |
| 449 | Sjögren | `Sjogren_Ocular_Man` | Manifestaciones | REU-03 | Valoración explícita de cada sistema sin valor negativo por defecto. |
| 450 | Sjögren | `Sjogren_Oral_Man` | Manifestaciones | REU-03 | Valoración explícita de cada sistema sin valor negativo por defecto. |
| 451 | Sjögren | `Sjogren_Glandular` | Manifestaciones | REU-03 | Valoración explícita de cada sistema sin valor negativo por defecto. |
| 452 | Sjögren | `Sjogren_Articular_Man` | Manifestaciones | REU-03 | Valoración explícita de cada sistema sin valor negativo por defecto. |
| 453 | Sjögren | `Sjogren_Cutaneo` | Manifestaciones | REU-03 | Valoración explícita de cada sistema sin valor negativo por defecto. |
| 454 | Sjögren | `Sjogren_Pulmonar` | Manifestaciones | REU-03 | Valoración explícita de cada sistema sin valor negativo por defecto. |
| 455 | Sjögren | `Sjogren_Renal` | Manifestaciones | REU-03 | Valoración explícita de cada sistema sin valor negativo por defecto. |
| 456 | Sjögren | `Sjogren_Neurologico` | Manifestaciones | REU-03 | Valoración explícita de cada sistema sin valor negativo por defecto. |
| 457 | Sjögren | `Sjogren_Hematologico` | Manifestaciones | REU-03 | Valoración explícita de cada sistema sin valor negativo por defecto. |
| 458 | Sjögren | `Sjogren_Linfoma_Riesgo` | Seguridad | REU-03 | Conservar la evaluación histórica. No inferir el riesgo de un hallazgo aislado. |
| 459 | Sjögren | `Sjogren_Manifestaciones_Descripcion` | Detalle | REU-12 | Conservar texto y registrar nuevos hallazgos por sistema. |
| 460 | Sjögren | `ANA_Sjogren` | Biomarcador | REU-07 | Una entrada por biomarcador y muestra. Histórico y actual diferenciados. |
| 461 | Sjögren | `FR_Sjogren` | Biomarcador | REU-07 | Una entrada por biomarcador y muestra. Histórico y actual diferenciados. |
| 462 | Sjögren | `Anti_Ro_Sjogren` | Inmunología | REU-12 | Ro y La separados con estado y fecha. |
| 463 | Sjögren | `Anti_La_Sjogren` | Inmunología | REU-12 | Ro y La separados con estado y fecha. |
| 464 | Sjögren | `C3_Sjogren` | Complemento | REU-08 | Resultado, unidad y fecha. |
| 465 | Sjögren | `C4_Sjogren` | Complemento | REU-08 | Resultado, unidad y fecha. |
| 466 | Sjögren | `Crioglobulinas` | Pruebas | REU-12 | Resultado documentado. Sin activación de un dominio por inferencia. |
| 467 | Sjögren | `Proteinograma` | Pruebas | REU-12 | Resultado documentado. Sin activación de un dominio por inferencia. |
| 468 | Sjögren | `Biopsia_Glandula_Salival` | Biopsia | REU-12 | Fecha, resultado e índice de focos si consta. |
| 469 | Sjögren | `Test_Schirmer` | Schirmer | REU-12 | Conservar ojo, unidad y fecha. |
| 470 | Sjögren | `Tincion_Ocular` | Tinción | REU-12 | Escala y valor por ojo. |
| 471 | Sjögren | `Flujo_Salival` | Saliva | REU-12 | Especificar método, fecha y unidad. |
| 472 | Sjögren | `Ecografia_Glandular` | Ecografía | REU-12 | Resultado por glándula y fecha. |
| 473 | Sjögren | `PCR_Sjogren` | Analítica | REU-05 | Conciliar por muestra y unidad con la entrada general. |
| 474 | Sjögren | `VSG_Sjogren` | Analítica | REU-05 | Conciliar por muestra y unidad con la entrada general. |
| 475 | Sjögren | `Otros_Hallazgos_Analitica_Sjogren` | Analítica | REU-08 | Conservar histórico. Nuevos hallazgos estructurados. |
| 476 | Sjögren | `Trat_Sintomatico_Sequedad` | Tratamiento | REU-09 | Conservar literal y dosis. Enlazar con finalidad solo si está documentada. |
| 477 | Sjögren | `Trat_Sintomatico_Sequedad_Dosis` | Tratamiento | REU-09 | Conservar literal y dosis. Enlazar con finalidad solo si está documentada. |
| 478 | Sjögren | `Trat_Inmunomodulador` | Tratamiento | REU-09 | Conservar literal y dosis. Enlazar con finalidad solo si está documentada. |
| 479 | Sjögren | `Trat_Inmunomodulador_Dosis` | Tratamiento | REU-09 | Conservar literal y dosis. Enlazar con finalidad solo si está documentada. |
| 480 | Sjögren | `essdaiConstitutional` | ESSDAI | REU-02 | Nivel explícito del dominio y regla de versión. Nunca inferirlo del total. Niveles 0, 1, 2. |
| 481 | Sjögren | `essdaiLymphadenopathy` | ESSDAI | REU-02 | Nivel explícito del dominio y regla de versión. Nunca inferirlo del total. Niveles 0, 1, 2, 3. |
| 482 | Sjögren | `essdaiGlandular` | ESSDAI | REU-02 | Nivel explícito del dominio y regla de versión. Nunca inferirlo del total. Niveles 0, 1, 2. |
| 483 | Sjögren | `essdaiArticular` | ESSDAI | REU-02 | Nivel explícito del dominio y regla de versión. Nunca inferirlo del total. Niveles 0, 1, 2, 3. |
| 484 | Sjögren | `essdaiCutaneous` | ESSDAI | REU-02 | Nivel explícito del dominio y regla de versión. Nunca inferirlo del total. Niveles 0, 1, 2, 3. |
| 485 | Sjögren | `essdaiPulmonary` | ESSDAI | REU-02 | Nivel explícito del dominio y regla de versión. Nunca inferirlo del total. Niveles 0, 1, 2, 3. |
| 486 | Sjögren | `essdaiRenal` | ESSDAI | REU-02 | Nivel explícito del dominio y regla de versión. Nunca inferirlo del total. Niveles 0, 1, 2, 3. |
| 487 | Sjögren | `essdaiMuscular` | ESSDAI | REU-02 | Nivel explícito del dominio y regla de versión. Nunca inferirlo del total. Niveles 0, 1, 2, 3. |
| 488 | Sjögren | `essdaiPeripheralNervousSystem` | ESSDAI | REU-02 | Nivel explícito del dominio y regla de versión. Nunca inferirlo del total. Niveles 0, 1, 2, 3. |
| 489 | Sjögren | `essdaiCentralNervousSystem` | ESSDAI | REU-02 | Nivel explícito del dominio y regla de versión. Nunca inferirlo del total. Niveles 0, 2, 3. |
| 490 | Sjögren | `essdaiHematological` | ESSDAI | REU-02 | Nivel explícito del dominio y regla de versión. Nunca inferirlo del total. Niveles 0, 1, 2, 3. |
| 491 | Sjögren | `essdaiBiological` | ESSDAI | REU-02 | Nivel explícito del dominio y regla de versión. Nunca inferirlo del total. Niveles 0, 1, 2. |

## Fuentes y límites

**Base revisada el 27 de diciembre de 2026.** [Repositorio y código de referencia](https://github.com/b32majus/Hub-Clinico-Badajoz/tree/bcccb395c42ec11c2185a0f843536ff96aaf72f0), rama `promueve/nexus-v4`, HEAD `bcccb395c42ec11c2185a0f843536ff96aaf72f0`. PR #1170, #1169, #1168 y #1167 integradas de forma encadenada. La última incorporó R26.1 a la rama de referencia. Se ha comprobado el código en GitHub y la coincidencia del SHA de las referencias del VPS. No se ha comprobado la caché del navegador de un usuario ni se ha vuelto a publicar la aplicación.

**Seguimiento en GitHub.** [#865 Reuma](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/865) · [#719 LES](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/719) · [#720 Sjögren](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/720) · [#1052 alcance clínico](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/1052) · [#717 unidad PCR](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/717) · [#1048 lector](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/1048) · [#1160 recorrido previo](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/1160). Abiertas al corte. La tarjeta #1160 describe hallazgos de una base anterior. La corrección de PCR general ya está documentada en R26.1. No confundirla con la duplicidad de resultados específicos.

### Referencias de ejecución

- [AGENTS.md](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/AGENTS.md)
- [opencode.json](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/opencode.json)
- [DESIGN.md](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/DESIGN.md)
- [docs/INDEX.md](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/docs/INDEX.md)
- [docs/ops/WORK_ORDER_STATUS.md](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/docs/ops/WORK_ORDER_STATUS.md)
- [docs/DECISIONES.md](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/docs/DECISIONES.md)
- [docs/PREGUNTAS_ABIERTAS.md](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/docs/PREGUNTAS_ABIERTAS.md)
- [docs/CONTRATO_DATOS_REUMA_V2.md](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/docs/CONTRATO_DATOS_REUMA_V2.md)
- [docs/ORDEN_COLUMNAS_EXCEL_REUMA_V2.md](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/docs/ORDEN_COLUMNAS_EXCEL_REUMA_V2.md)

El archivo versionado en este corte es opencode.json. No se encontró opencode.jsonc en la raíz. Revalidar la configuración al ejecutar. No se ha iniciado ni modificado ninguna sesión de desarrollo.

### Localización de las correcciones

| Punto | Archivo y referencia | Qué se ha comprobado en código |
| --- | --- | --- |
| Brote | [modules/formController.js · 358](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/formController.js#L358) | Se controla la visibilidad. Las dos recogidas leen el detalle en las líneas 1933 y 2510. |
| Ausencias | [modules/formController.js · 1937](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/formController.js#L1937) | La casilla se convierte en SI o NO. Revisar también 1981, 2513 y 2554. |
| Ausencias | [modules/exportManager.js · 624](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/exportManager.js#L624) | El constructor de LES usa NO por defecto. Revisar también 708 para Sjögren. |
| Daño | [modules/scoreCalculators.js · 707](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/scoreCalculators.js#L707) | La condición hasAny basta para devolver el subtotal agregado. |
| ESSDAI | [modules/scoreCalculators.js · 756](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/scoreCalculators.js#L756) | Se admite el intervalo 0–3 para cada dominio y hasAny para el total. |
| ESSPRI | [modules/scoreCalculators.js · 740](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/scoreCalculators.js#L740) | Se exigen las tres respuestas. Preservar esta protección. |
| Analítica | [modules/exportManager.js · 2355](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/exportManager.js#L2355) | Las secciones específicas leen pcrLes y pcrSjogren. Revisar también 2392. |
| Solicitud | [modules/pharmacyRequest.js · 220](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/pharmacyRequest.js#L220) | La selección de campos de la solicitud puede seguir un orden distinto al TXT. Revisar también 256. |
| Lectura | [modules/dataManager.js · 222](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/modules/dataManager.js#L222) | Existen alias para los resultados. El alias no comprueba que la evaluación esté completa. |
| Panel | [scripts/script_dashboard.js · 617](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_dashboard.js#L617) | El panel interpreta números de actividad. Aplicar primero la comprobación de validez. |
| Estadísticas | [scripts/script_estadisticas.js · 75](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/scripts/script_estadisticas.js#L75) | Verificar completitud y denominador antes de incluir una medición. |
| Pruebas previas | [tools/reuma_cero_real_browser_check.mjs · 198](https://github.com/b32majus/Hub-Clinico-Badajoz/blob/bcccb395c42ec11c2185a0f843536ff96aaf72f0/tools/reuma_cero_real_browser_check.mjs#L198) | Hay casos de vacío y cero. Añadir parciales y segunda visita sin debilitar lo que ya se comprueba. |

### Evidencia clínica para contrastar con Reumatología

- [Guía de uso del ESSDAI, Seror y colaboradores](https://rmdopen.bmj.com/content/1/1/e000022). Definiciones y niveles por dominio.
- [Desarrollo del ESSPRI](https://pubmed.ncbi.nlm.nih.gov/21345815/). Medidas comunicadas por el paciente.
- [Criterios ACR/EULAR 2016](https://pubmed.ncbi.nlm.nih.gov/27785888/). Campos objetivos de Sjögren. No automatizar el diagnóstico.
- [Instrumentos de actividad y daño en LES](https://pmc.ncbi.nlm.nih.gov/articles/PMC3812450/) y [SLICC Damage Index](https://sliccgroup.org/research/slicc-damage/). Separación de actividad y daño, dominios e ítems.

### Materiales internos y nivel de evidencia

- ReumaNEXus_Sjogren_01_LES_03.html. Diseño de las cuatro visitas y de los bloques comunes. La maqueta de tratamiento quedó adaptada para uso sin conexión. Prevalece el componente integrado en la aplicación.
- ReumaNEXus_Pendientes_2026-12-27.html y pruebas de la comparativa LES. Evidencia previa de R23–R26, brote retirado, discrepancias y alcance por patología. Los identificadores R23–R26 son fichas del inventario, independientes de la versión de la aplicación.
- Reuma_646_Trazabilidad_R01.md y Reuma_Farmacia_R03_Decisiones.md. Límites de la transición de Excel y de la gestión de medicamentos. El formato físico futuro permanece abierto.

**Estado al cierre del plan.** Se ha revisado el código, comprobado la correspondencia de las 126 cabeceras y utilizado las pruebas anteriores como referencia. Las pruebas previas de Sjögren incluyeron R26.1. La evidencia anterior de lupus requiere repetición en la base de ejecución. No se ha cambiado ninguna pantalla, dato, rama, ticket, PR ni documento del repositorio. No hay validación de piloto.
