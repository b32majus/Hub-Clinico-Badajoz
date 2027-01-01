# NEXus V4 · Maestro de pendientes transversales

31/12/2026 · [Integración PREP-07](tramos/NEXUS-PREP-07-INT.md) · La PR y Pages determinan el estado de publicación. Las fichas previas conservan su contexto histórico.

## Resultado de PREP-07 y límites

**Farmacia · Hoja de destino.** [07D.1](tramos/NEXUS-PREP-07D.1.md) protege una copia pendiente con TSV en el libro de continuidad DEMO. Si el acto figura en otra hoja, se indica la discrepancia al preparar otra copia. Corregir el libro y volver a cargarlo. No se auditan registros sin pendiente ni se acredita persistencia en Office.

**Reuma · Presentación.** [07C.1](tramos/NEXUS-PREP-07C.1.md) ajusta las pruebas de escritorio de Ayuda y RAPID3. Los tamaños estrechos siguen disponibles por separado. Mantener Sjögren en observación en la nocturna ordinaria.

## Qué decidir primero

1. **T02, P0.** Antes de datos reales, acordar qué se conserva, durante cuánto tiempo y cómo se recupera sin exponer la sesión al siguiente profesional.
2. **T01 y T03, P1.** Antes de confiar en una transferencia, verificar identidad, destino y contenido del acto al releerlo. La adaptación de SheetJS a R17 se publicó en #1257. Quedan la conectividad y la configuración del centro.
3. **T04–T07.** Cualificar la combinación exacta de centro, servicio y paquete. No consta aquí autorización para datos reales. Una fecha objetivo, una demo o una CI verde no bastan.

A = trabajo que puede preparar el equipo NEXus autónomamente. P = decisión de profesionales o coordinación del proyecto. I = Informática del centro y, cuando corresponda, seguridad y protección de datos. Cada columna indica la siguiente evidencia o decisión. Esta clasificación no concede permisos de ejecución.

## Reconciliación y procedencia

| Fuente | Resultado | Consecuencia |
|---|---|---|
| [GitHub](https://github.com/b32majus/Hub-Clinico-Badajoz/tree/afeb8a34811ea279ff4d10ac6915c58c24d62680) | Base afeb8a34 en promueve/nexus-v4. PR #1257 y #1259 fusionadas, CI y Pages correctos | Conservar el acceso común, el filtro por sexo y la lectura R17 |
| VPS | Espejo coincidente, NEXUS-PREP-INT-R2 en DONE. checkout-sil en 915b738 es histórico | Los cuatro candidatos de 04A y 06A/B/C ya están archivados localmente. No reintegrar |
| [Kanban 2](https://github.com/users/b32majus/projects/2) | 115 elementos en el corte, sin duplicados de issue por número y repositorio. #1258 en Done | 45 issues y 20 PR contrastadas. Ver [clasificación](tramos/NEXUS-PREP-07A.1.md). Sin cambios de tarjetas históricas |
| Coordinación | Derma conserva su integración y Farmacia sus desarrollos de interfaz | Las referencias de versión en las páginas de Farmacia se generan sobre la base publicada. Reconciliar al integrar las ramas de servicio |

Fuentes de lectura: [índice](../INDEX.md), [estado de trabajo](WORK_ORDER_STATUS.md), [protocolo](TRABAJO_PARALELO.md), [tickets](PROMUEVE_CANDIDATE_TICKETS_20261011.md), [trazabilidad](PROMUEVE_REQUIREMENTS_TRACEABILITY_20261011.md), [continuidad Reuma](../reuma/CONTINUIDAD_REUMANEXUS.md), [REU-24ABC](tramos/REU-24ABC.md) y fuentes técnicas en PREP-01. En el VPS: BACKLOG.md, HANDOFF.md, ReumaNEXus_Pendientes_Maestro.md, INVENTARIO_NEXUS_20261023.md, PENDIENTES_IDEAS_Y_AUDITORIAS_NEXUS_20261026.md, PLAN_ORDEN_Y_LIMPIEZA_NEXUS_20261026.md y PREGUNTAS_PILOTO_20261205.md. Las auditorías históricas aportan procedencia. No reabrir correcciones solo por aparecer en un listado antiguo.

## Plataforma y dato común

| ID y situación | A · Equipo NEXus | P · Profesionales | I · Hospital |
|---|---|---|---|
| T02 · P0 parcial #621 → #713 → #716, Q28 | Conservar correcciones N49/N59. Inventariar memoria, borradores y restos. Ensayar fallo, recuperación, duplicación y cambio de usuario con datos sintéticos | Decidir descarte, caducidad por categoría, recuperación y responsable | Aprobar política de puesto compartido, limpieza, copias, permisos y recuperación |
| T01 · P1 parcial #1043 #721, #1090 #1097 | Conservar la comprobación de destino de 07D.1 donde el libro lo exige. Separar copia, coincidencia en la hoja y persistencia institucional | Acordar quién confirma destino y qué hacer si falla o se repite | Verificar pegado y relectura en Office corporativo, permisos y concurrencia |
| T03 · P1 parcial #715 | SheetJS local 0.20.3, lectura densa y dispersa R17, manifiesto, respaldo y versión por recurso en #1257. Revisar dependencias restantes, licencias y documentación de despliegue | Identificar consultas externas necesarias y derechos Q33 | Decidir alojamiento, CSP, proxy, registros, caché y salida permitida |
| T14 · P2 integrado #925 #1031 #1058 #1069 #1114 #1123 | Respaldo probado con CIMA simulada. Verificar envase y conservación de edición manual | Confirmar conducta ante catálogo desactualizado. Elegir nombre no prescribe | Acordar acceso AEMPS y recepción de catálogo fechado |
| T15 · P2 parcial #1032 #1115 #1139 | Libro inválido sobre sesión válida, conservación de fuente y selección por CIP. Comprobar separación demo y real | Validar mensajes, profesional y libro obligatorios también en demo | Verificar aislamiento y restricciones del perfil |
| T16 · P1 publicado #1196 #1197 | Mantener caché por recurso, reserva, rama aislada, PR borrador y fusión única | Sin decisión funcional nueva | Verificar caché del proxy al cambiar versión |

## Pilotos separados

En todas las filas faltan evidencias completas de conformidad profesional y técnica. Registrar nombre del responsable y suplente, versión exacta, libro y fecha, equipo, resultado, incidencia y criterio de parada. Los objetivos del plan del 03/12 para Cáceres FH (14/12) y Badajoz y Mérida Reuma (11/01/2027) no prueban adopción.

| ID y paquete | A · Evidencia pendiente | P · Servicio | I · Centro |
|---|---|---|---|
| T04 Badajoz FH #724, paquete existente | Identificar SHA, F01–F05 y E01–E03, libro anterior, fallo y retorno | FH valida circuito y responsable de entrega | Equipo, respaldo y restauración en destino |
| T05 Badajoz Reuma #725, copia anterior a #1161 | Comparar con R17 y REU-24, R01–R07, visor, nota y sesión. Sin migrar libros antiguos | Reuma confirma libro y salida asistencial | Prueba del paquete exacto en puesto corporativo |
| T06 Cáceres FH #726, histórico 0.6 congelado | Mantener histórico. En copia revisada pacientesDemo false y ausencia de farmacia_renovaciones.html. Reconfirmar contenido, F01/F02 y retorno | FH delimita si incluye renovaciones y qué plantilla acepta | Aislamiento, copia anterior y reversión |
| T07 Mérida Reuma | No se localizó paquete equivalente en las rutas revisadas. Identificar versión y configuración | Confirmar circuito, código y unidades propios | Acreditar origen, equipo, acceso y permisos |
| T07 Candelaria #1054 #1063, copia localizada | Registrar SHA y contrastar X-REU-SPA y PCR mg/dL sin extrapolar a Mérida | Validar código, unidades y uso real | Cualificar su entorno por separado |

## Cruces entre servicios

| ID | A · Equipo NEXus | P · Profesionales | I · Hospital |
|---|---|---|---|
| C01 #696 R28 demo | Distinguir Enfermería v11.1 de 22 columnas y libro FH v12 de 168. Comprobar ida y retorno con dos usuarios | Enfermería solicita, FH confirma renovado o no renovado | Excel de escritorio, permisos y concurrencia |
| C02 #731 | Mapear canal y materiales | Cáceres decide citas, correo, responsable y PREM | Canal institucional |
| C03 #732 | Recoger tiempos y derivaciones | Acordar agendas, Digestivo y Preventiva | Capacidades de agenda |
| C04 #733 | Inventariar duplicación antes de añadir registros | Validar cambios de tratamiento | Versiones y opciones disponibles |
| C05 #734 | Preparar ficha de medición | Elegir basal, numerador, denominador, contrapesos y experiencia | Disponibilidad y acceso a fuentes |
| C06 #1049 · Todo | El informe de Reuma ya se ofrece en primera visita y seguimiento por #1253. Delimitar otros servicios antes de cerrar o dividir la tarjeta | Revisar el texto antes de entregar | Fijar el circuito de entrega |
| C07 #1066 idea | Sin campos nuevos | Decidir utilidad, interrupciones y abandono | Solo si se aprueba |

## Auditorías pendientes sin duplicar trabajo

| ID | Evidencia autónoma pendiente | Validación externa |
|---|---|---|
| A01 | Por rol, distinguir presente, conectado, visible, recorrido soportado, relectura y publicado | P valida utilidad e I el puesto |
| A02 #570 | El sondeo de 300 ms en modules/customSelect.js comprueba cambios de selección sin eventos y omite pestañas ocultas. Medir antes de retirarlo. Separar la limpieza de CSS | P solo si cambia el uso |
| A03 #389 | N47 por unidades, D4 esquema y versión, D5 utilidades y tiempos. Teclado, zoom y lector | P accesibilidad e I entorno |
| A04 | La nocturna de 31/12 a las 03:28 midió 49/66 en 501e71f. Las 17 alertas se distribuyen en la tabla de 07A. No hay un resultado nocturno equivalente para la nueva base en este corte | Verificar Office en el centro por separado |
| A05 | Trazar variable, autor, fecha, unidad, cero, vacío, No y NA hasta libro, visor, CSV y salida prevista. Separar pacientes | P valida significado. I acredita destino institucional |
| A06 | Versionar paquete y configuración, ensayar caché, retorno y restauración sintética | P acuerda parada e I valida soporte y recuperación |

G01 #856–865 son agrupadores. No sumarlos como diez tareas nuevas. Mantener los hallazgos funcionales en los maestros de servicio.

## Diferido por decisión previa

- T08 #1023, perfiles por hospital aplazados el 25/11. Mantener paquetes fijos diferenciados. P define variaciones e I valida configuración.
- T09 #1051 y T10 #1050 #722. Servidor, Bridge, Processor, QR, identidad, FHIR y openEHR requieren acuerdos con SES. Los mapeos y #750 no acreditan integración. Separar identidad, transporte y confirmación de persistencia.
- T11 #694. FarmaTool y PreSalud pendientes de versión, acceso y confirmación de destino. Copiar texto no acredita registro externo.
- T12, configurador V5, sigue como idea. T13 #1056, cambio de rama diferido con revisión de Pages, enlaces, automatismos y reversión.

## Antecedentes técnicos de PREP-01B, PREP-02 y PREP-03

Las comprobaciones de este apartado corresponden a 21a32af5. PREP-07A actualiza el estado de cada trabajo sin convertir una propuesta de sesión o persistencia en política aprobada. El diagnóstico original PREP-01 se conserva en su rama privada.

**T03 · PREP-01B.** La incompatibilidad observada en la simulación inicial se resolvió en [PREP-04A](tramos/NEXUS-PREP-04A.md). La prueba de compatibilidad se integró en tools/reuma_cdn_sri_check.mjs. Conservarla al actualizar el lector.

### T02 · PREP-02 · Retención y recuperación

Regla recuperada de Q28, R14–R16, #1076, #1092, #1139 y [manual 06](../manual-tecnico/06-borrador-y-datos-navegador.md). Reuma y FH requieren profesional y libro también en demo. Nuevo paciente preserva ambos y exige confirmar el descarte cuando corresponde. La recuperación de F5 está prevista dentro del mismo turno. No es un respaldo ni autenticación hospitalaria.

**Ampliación de Q28 · [PREP-08](tramos/NEXUS-PREP-08-PUB.md).** Terminar cierra el contexto local y avisa a las duplicadas activas del turno. Probado en Chromium con Reuma, FH e Inicio. Sin garantía de entrega en suspensión, restauración o transición. Verificar todas las ventanas antes del relevo. T02 sigue pendiente para piloto.

| Categoría y responsable propuesto | Límite observado o propuesto | Fallo y condición de aceptación |
|---|---|---|
| Profesional, turno, libro y punteros · servicio e Informática | sessionStorage por pestaña, cierre explícito en nx-shell.js. Duración máxima e inactividad por decidir | Tras relevo incluso con nombre idéntico, exigir entrada y libro, sin datos recuperados del profesional anterior. Probar Atrás, restauración del navegador y pestaña duplicada |
| Consulta y borrador Reuma · profesional del turno | Referencia ligada a turno, carga, CIP y acto (script.js:680–700). Borrador por visita y sesión (modules/reumaBorrador.js). Cierre, descarte o exportación según el flujo | Ante cuota, evitar una copia desfasada y avisar. Al cambiar de CIP, impedir arrastrar la visita anterior. La exportación puede preceder al guardado real |
| Ficha y borradores FH · farmacéutico | Alta manual y ficha existente tienen ámbitos distintos. R27–29 vinculan los borradores a identidad y carga. La fecha sugerida no equivale a realizada | Al cambiar solicitud, paciente o libro, comprobar pertenencia antes de recuperar. No convertir la restauración en un acto nuevo |
| Transferencia FH · emisor | Una por pestaña. La ordinaria puede contener TSV y CIP. Si Seguimiento incluye eventos adversos solo se guarda la señal técnica en sesión y el contenido permanece en memoria de la pantalla | Al perder la pantalla, consultar el libro antes de descartar o repetir. No prometer recuperar la copia transitoria |
| Preferencias y residuos históricos · equipo e Informática | localStorage reservado a preferencias no clínicas. Existe retirada de claves antiguas en modules/dataManager.js y nx-shell.js | Probar perfil corporativo usado y limpio. Inspeccionar claves heredadas, sesión restaurada, IndexedDB y cachés con datos sintéticos |
| Portapapeles, descargas, impresión y libro guardado · hospital | Fuera del cierre de la pestaña. El centro decide destino, acceso, caducidad y copias | Probar historial del portapapeles, permisos, carpeta temporal y restauración en puesto compartido. No atribuir a Terminar una limpieza del sistema operativo |

**Comprobación histórica de PREP-04 en Chromium.** farmacia_storage_policy_check.mjs pasó en su alcance. nexus_sesion_r14_browser_check.mjs se detuvo en la línea 68 al esperar restauración automática. Al reproducir solo ese tramo en memoria e incluir el botón visible «Continuar visita», se recuperó el diagnóstico secundario a 0, 100 y 500 ms. Mismo resultado en la demo R17 sin CIP. Con CIP sintético y fecha se verificaron identidad y diagnóstico a 0 y 500 ms. En otra entrada desde la última visita de la demo, Terminar devolvió a Inicio y desaparecieron la referencia de CIP, acto y turno consultados. No se imprimieron identificadores ni se alteró el DOM. El resto de la prueba R14 no llegó a ejecutarse. La versión privada de 04B incluyó el paso de continuación y pasó el recorrido. En 07B pasaron los 11 controles del recorrido sobre ce331daa. La issue #1076 de la aplicación permanece cerrada.

**Pendiente de centro.** Establecer duración del turno e inactividad por categoría, recuperación permitida ante cierre accidental, autoridad para descartar y procedimiento si falla el equipo. La aplicación por sí sola no acredita estas garantías. Usar antes del piloto una prueba sintética conjunta de relevo, pérdida de almacenamiento y recuperación de la última copia confirmada.

### T01 · PREP-03 y contraste de 07D · Qué acredita una exportación

[Manual 05](../manual-tecnico/05-fronteras-exportacion.md), ADR-005/006, #671, #721, #1043 y PR #1090/#1097. Conservar la frontera común y los adaptadores. El contrato de resultado tipado sigue pendiente de implementación completa. No crear un segundo mecanismo de copia.

| Evidencia | Interpretación para el profesional | Tratamiento según el contrato |
|---|---|---|
| Fila construida y validada | Preparada, sin prueba de que haya salido | No declarar entrega |
| Copia o descarga confirmada | Disponible para transferencia manual. Pegar una sola vez en la hoja indicada y guardar | prepared_for_transfer. Sin confirmación de persistencia |
| Reintento idéntico | Mismos valores e identificadores. No repetir el pegado si ya consta | Mantener identidad y comprobar el destino ante dudas |
| Libro recargado con filas y hoja correctas | El acto está en el destino de esa copia observada | Evidencia para conciliación. No prueba unicidad global, última versión ni registro SES |
| Identificador igual con filas diferentes | Revisar discrepancia, sin sobrescribir ni fusionar | conflict si se confirma la incompatibilidad |
| Sin evidencia, fallo o rechazo | Informar del fallo, verificar el libro antes de volver a emitir | Distinguir rejected de outcome_unknown. No presentarlos como guardado |
| Escritura duradera y destino verificados | Persistido solo en el destino cualificado | persisted exige evidencia adicional. already_recorded exige comprobar el acto previo |

scripts/farmacia_continuidad.js conserva la identidad y permite recuperar o descartar expresamente. scripts/farmacia_seguimiento.js contempla fallos y copia transitoria. En scripts/farmacia_common.js la comparación por contenido de 07D se amplía con wrong_sheet en 07D.1 para el libro de continuidad DEMO. El resto de los libros mantiene la comparación anterior. No confundir la copia de texto JARA con la incorporación a la historia clínica.

**Evidencia dirigida.** farmacia_export_boundary_check.mjs 10/10 y farmacia_export_clipboard_check.mjs 22/22, controles de contrato y estructura. farmacia_export_v2_parallel_activation_browser_check.mjs pasó en Chromium con permisos de portapapeles del contexto de prueba. En Validación comprobó 168 posiciones, reintento idéntico y recuperación de la copia original al editar el fármaco. No equivale a QA de los tres actos en Office. No se escribió ningún libro.

**Prueba pendiente en destino.** Con un libro sintético autorizado, pegar una vez, guardar, cerrar, reabrir y recargar. Comprobar fecha, autor, hoja, identidad, número de filas y contenido. Repetir con conflicto de una celda, pegado incompleto y dos usuarios o escritor único controlado. Acordar quién concilia y decide la corrección. La validación queda abierta mientras se desconozcan los permisos, la concurrencia y la recuperación en el centro.

### Ficha para reunión conjunta de cada centro · sin enviar

| Pregunta que hay que resolver | Evidencia solicitada |
|---|---|
| ¿Qué paquete y circuito se van a usar y quién puede detener el piloto? | Centro, servicio, responsable, suplente, versión de libro, SHA, configuración y alcance de datos autorizados |
| ¿Qué ocurre si el equipo no tiene salida a Internet o pierde la red interna? | Origen autorizado, navegador, política CSP efectiva, proxy, CIMA, enlaces permitidos y prueba de contingencia |
| ¿Qué puede recuperar el siguiente usuario del equipo? | Perfil, caducidad, bloqueo, restauración de pestañas, limpieza e historial del portapapeles, descargas y registros |
| ¿Dónde queda el dato definitivo y quién resuelve una discrepancia? | Ubicación y permisos del libro, versión Office, escritor único o concurrencia, confirmación y relectura, procedimiento de incidencia |
| ¿Cómo se vuelve a la versión anterior sin perder actos? | Custodio, copia previa, restauración sintética, revisión de dependencias y aceptación técnica documentada |

No dar por cualificado un centro sin respuestas y evidencias propias. Registrar fecha, resultado observado, excepción, responsable y revisión pendiente. Separar permisos para demostración sintética y uso asistencial.

### Decisiones tras revisar PREP-07

Acordar con profesionales el criterio de conciliación y con Informática la política de sesión. El contrato de PREP-04C sigue siendo una propuesta privada. El trabajo futuro de conectividad y piloto debe distinguir por centro la versión de Office, custodia, copia de referencia, concurrencia y recuperación. Mantener el despliegue de PREP-07 pendiente de revisión.
