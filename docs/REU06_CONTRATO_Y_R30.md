# REU-06 · Qué se puede recuperar después del pegado

Rama de revisión de [#1182](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/1182) a partir de [#1180](https://github.com/b32majus/Hub-Clinico-Badajoz/pull/1180) en `27d89649`. Sin integración. [Plan y casos de prueba](ReumaNEXus_Plan_LES_Sjogren_R01.md).

## Decisión de compatibilidad

Un acto conserva una fila y un único pegado. El ancho solo identifica el libro vigente cuando coinciden también las cabeceras. No hay un objetivo de columnas para el sucesor. El rediseño R05 se toma como hipótesis de trabajo, pendiente de cerrar contra ambos formularios. No se crea una segunda hoja de tratamientos ni se fija una nueva plantilla.

| Libro al cargar | Conducta | Motivo |
|---|---|---|
| Cinco hojas con cabeceras V2 exactas desde A1, en orden | Consulta y copia de filas compatibles | Las dos plantillas del repositorio se verifican contra el mismo perfil |
| Versión anterior parcial o faltan hojas | Consulta con aviso. Botón de copia protegido incluso en otra hoja completa | Evitar una mezcla de contratos dentro del libro |
| Cabecera duplicada, desplazada, con huecos, reordenación de un libro completo o versión declarada desconocida | Rechazo antes de sustituir el contexto | Coincidir en anchura no identifica un perfil |
| Cuarta línea de un grupo o colección nueva sin representación | Aviso antes del portapapeles de Excel. Conservar la edición | No recortar para que quepa |
| Libro futuro de una sola fila por visita | Alta explícita de un adaptador cuando esté definida la plantilla | Emparejar por claves, revisar capacidades y demostrar escritura y lectura antes de abrir controles |

El botón de copia sigue requiriendo antes la nota TXT. El aviso de Excel no revierte la copia anterior del TXT. La comprobación se refiere al archivo cargado en la app. El navegador no puede inspeccionar en qué ventana, hoja o celda de Excel acaba pegando el profesional.

## Contrato comprobable

- [Perfil de visita](../modules/reuma_visit_profile.js) `reuma-v2.646.1`. Cada campo declara clave, tipo de transporte, representación de ausencia, unidad o referencia, aplicabilidad por visita y destino físico. PV/SEG indica disponibilidad en la fila común, sin garantizar que exista control en ambas vistas. Una unidad nula no autoriza a suponerla. Se preservan literales antiguos, vacío, ND, NA y cero. No se equiparan SLEDAI y SLEDAI-2K.
- El acto y la proyección existentes siguen generando la fila. El adaptador contrasta el libro y las capacidades antes de entregarla. Los lectores de la app siguen usando las cabeceras del libro. La marca de versión y carga viaja con la caché de pestaña y vincula el borrador a su sesión. No se añade ninguna columna al maestro.
- La clave de tratamiento separa rol, familia, posición y atributo. Los 27 huecos de V2 reúnen 135 atributos de fármaco, dosis, vía, pauta y otra pauta, más seis posibles inducciones. La posición identifica un hueco de V2, nunca una línea terapéutica longitudinal. Conservar además los literales históricos y los tratamientos específicos. No hay equivalencia automática entre un plan y medicación activa.
- [Ensayo de observaciones](../tools/reuma_observaciones_ensayo.mjs) `reuma-observaciones/ensayo-1`. Diccionario y ejemplos sintéticos aislados. Un acto puede revisar la misma observación y una fecha puede incluir varias muestras. Se mantienen paciente, acto, muestra, fecha, resultado y unidad originales. Las discrepancias quedan fuera del cálculo hasta conciliación. Los ítems y la lateralidad conservan valores independientes. La estructura de ensayo no es el futuro Excel.
- El perfil V2 no representa muestras identificadas, fechas independientes de sangre y orina, eventos por fármaco ni todas las nuevas observaciones. No se han abierto esas capturas. No se reconstruyen métodos desde el literal de proteinuria ni se mezclan las unidades de PCR. El lector de PDF o texto continúa en #1048.

## R30 · Decisión terapéutica en seguimiento

**Hallazgo reproducido, P1 pendiente antes de piloto.** Al entrar en seguimiento de LES o Sjögren sin actuar en tratamiento, la petición a Farmacia expresa a la vez «Sin tratamiento activo registrado» y «Mantener tratamiento actual». La prueba reproduce la ruta mediante los botones de la interfaz. Es un problema de origen de la decisión y de coherencia de las salidas.

| Punto | Riesgo comprobable en código | Cambio propuesto para la WO de tratamiento |
|---|---|---|
| [Seguimiento](../seguimiento.html) y [recogida](../modules/formController.js) | Continuar aparece seleccionado y la decisión parte de continuar. Las listas de cambio se leen independientemente | Empezar sin decidir. Separar revisión del tratamiento y acción elegida. No deducir por el botón visible |
| [Borrador](../modules/reumaBorrador.js) | La clase activa puede convertirse en decisión recuperada | Persistir una elección explícita, incluido el estado vacío. Nunca reconstruir desde el estilo |
| [Nota y Excel](../modules/exportManager.js) | Los grupos de cambio pueden reaparecer en el plan. Revisar 200, 212 y los grupos 206–218 y extensiones | Una sola selección de acciones vigentes para todos los destinos. Al retirar un cambio, excluir todos sus atributos, también en F5 |
| [Solicitud FH](../modules/pharmacyRequest.js) | Una decisión implícita llega como mantener | Sin decisión, omitir la afirmación. Sin activo identificado, no afirmar continuidad. Distinguir solicitud y validación |

### Encaje con el rediseño

1. **Llegada y conciliación.** En primera visita, registrar qué traía el paciente. En seguimiento, ofrecer el último dato fechado como referencia. Distinguir sin revisar, revisión parcial, revisión completa y ausencia de tratamiento confirmada. La ausencia de registro no cierra un intervalo.
2. **Acción por medicamento.** Identidad estable de episodio y vínculo con el anterior. Registrar de forma explícita inicio, mantenimiento, ajuste, interrupción, suspensión o sustitución con fecha, motivo y atributos que consten. Un cambio puede coexistir con la continuidad de otro fármaco. La fecha de la visita no identifica por sí sola el acto ni acredita la administración.
3. **Proyección.** Conservar datos anteriores y posteriores a cada acción, orden y vínculo en la misma fila. Registrar por separado cuándo ocurrió y cuándo se supo. Por ejemplo, si el 15 de marzo se documenta que Alfa terminó el 20 de febrero y Delta comenzó el 25, el panel debe poder distinguir lo conocido el día 22 de la reconstrucción posterior. Un retorno Alfa → Beta → Alfa abre un segundo periodo de Alfa. No deduplicar por nombre. El adaptador resuelve las posiciones y comprueba la capacidad de todas las acciones antes de copiar. Si falta espacio, conservar la captura y bloquear la entrega. No inferir pauta, vía, inducción ni respuesta desde el nombre, una línea anterior o la selección de otra presentación.
4. **Prueba de cierre de R30.** En las cinco patologías ensayar sin decisión, sin activo, mantener explícito, acciones mixtas, cambio retirado, F5 y dos visitas en la misma fecha. Contrastar TXT, solicitud FH, fila, reapertura y panel. Repetir con cero, una, tres y cuatro líneas. Comprobar que solo se modifica el episodio elegido y que lo retirado no se emite. Requiere otra WO. REU-06 solo introduce la barrera de capacidad.

## Verificación y límites

- [Pruebas del contrato](../tools/reuma_visit_profile_check.mjs). Dos plantillas, perfiles no compatibles, ida y vuelta por celda, comparación independiente de las 27 posiciones y sus 141 atributos con la tabla R05, umbrales de tratamiento, QA14 e intercambio XLSX sintético para QA11–13. PCR 2,4 mg/dL y 18 mg/L se comparan como 24 y 18 mg/L. Un límite o una unidad ausente no entran en la serie exacta. La retirada de un método elimina valor y unidad de ese método.
- [Prueba en Chromium](../tools/reuma_visit_profile_browser_check.mjs). QA10 y QA18. Cambio de diagnóstico, CIE-10 del principal, diez visitas con pacientes sintéticos distintos el mismo día, portapapeles, libro parcial, formato desconocido, F5 y cuarta línea. Escritura y reapertura del XLSX mediante SheetJS, nueva sesión, panel, seguimiento y estadísticas. Los demás ensayos de copia usan cabeceras V2 completas sin cambiar sus expectativas.
- **Pendiente en Office de escritorio.** Con una copia vacía y casos sintéticos, pegar en A de la siguiente fila de la hoja indicada, comprobar fechas, identificadores, decimales, códigos, límites, ceros, última columna y ausencia de desplazamiento. Guardar, cerrar Excel, reabrir el archivo, cargar en Reuma y cotejar el panel, seguimiento y recuentos. Repetir con dos actos en el día. Verificar los avisos con libro antiguo y mixto. La automatización de SheetJS no demuestra las conversiones de Excel, el pegado de Office ni su comportamiento regional.
- Sin migración, sin cambios de decisión terapéutica, sin validación clínica y sin autorización de piloto. Reversión mediante retirada de la rama de revisión o reversión de sus commits en orden inverso.
