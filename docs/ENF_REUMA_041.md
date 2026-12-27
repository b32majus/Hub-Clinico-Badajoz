# ENF-04.1 · Consolidación del contacto enfermero

27 de diciembre de 2026 · WO-ENF-041-271226 · [Revisión de partida](ENF_REUMA_REV01.md)

Maqueta independiente en revisión. La aplicación, sus libros, la base publicada y sus rutas no cambian. Referencia de Reuma 970c87f. Se conserva la maqueta y la evidencia en el archivo privado de diseño.

## Recorrido

Desde cualquiera de los seis formularios se valida y se incorpora una versión al registro de la pestaña. Una preconsulta atendida permite añadir una sesión educativa del mismo contacto, con contexto fijado. Un seguimiento breve o una coordinación pueden referirse a una medición sin repetirla. Los formularios completos siguen disponibles por separado. Sin emparejamiento automático entre pantallas por identificador de paciente.

Se comprueban tres casos de [R01](ENF_REUMA_REV01.md). Una comunicación administrativa no supera el control de una señal. El circuito sintético exige activación y mensaje de valoración a Reumatología en ese asunto, con fecha del contacto y hora compatible. No se generaliza a ningún centro. Un plazo anterior a la cita requiere que esta no haya empezado, incluso con resultados mixtos. Un intento telefónico fallido de Seguimiento requiere canal y situación coherentes.

## Contrato de prueba

- Clave de versión formada por identificador de contacto y versión. No utilizar el minuto, el nombre, el código de paciente ni las referencias sintéticas de las filas como identificadores globales. La identidad dudosa solo permite la gestión sin vínculo cuando la ruta lo contempla.
- Un contacto agrupa actuaciones independientes con resultados, referencias a mediciones, tareas y datos de origen. El registro conserva las versiones rectificadas del acto único. Con actuaciones vinculadas o cambios de tarea se bloquea la sustitución del origen. Volver a incorporar sin cambios no añade otra actuación.
- Una tarea conserva el titular hasta la aceptación. Solicitud, rechazo, aceptación y cierre son hitos diferentes. El cierre de tarea no acredita decisión terapéutica. El historial de la tarea complementa los datos de la fila original.
- JSON de demostración por contacto. Las copias tabuladas siguen siendo individuales. Para el futuro intercambio con Reuma y Farmacia, verificar centro, identidad, episodio, versión, autor y fecha de cada fuente. Rechazar discrepancias y conciliar versiones. No sobrescribir actos de otro profesional ni inferir el inicio de tratamiento.

## Comprobaciones y límites

Pruebas automatizadas de interfaz en Chromium con datos sintéticos. Se ejercitan 34 casos de los seis módulos, copia individual y lectura de la descarga JSON. Seis rutas desde cero usan 6, 5, 7, 6, 14 y 9 acciones hasta copiar frente a 7, 6, 9, 6, 16 y 11 de referencia. Se cuenta una acción por botón, selección o entrada, sin menú, caso ni desplazamiento. Incorporar al registro es una acción adicional. Las filas de la ruta corta se comparan con la ruta completa de esta misma versión. No se estiman tiempos clínicos.

Faltan validación enfermera y protocolos por centro, conciliación longitudinal, integración y relectura de libros, persistencia, permisos y pruebas entre puestos. Al recargar se pierde la sesión. No hay envío, piloto, despliegue ni aprobación de reglas clínicas.
