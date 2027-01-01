# 06 — Borrador y datos en el navegador

Responde a: «¿qué se guarda mientras uso Nexus y qué queda al cerrar?».
Fuentes: `modules/reumaBorrador.js`, `modules/reumaCurrentPatient.js`,
`modules/dataManager.js`, `scripts/farmacia_common.js`,
`scripts/farmacia_current_patient_session.js`, `modules/prebiologicManager.js`,
`tools/nexus_datos_navegador_browser_check.mjs` y `docs/DECISIONES.md`
(filas del 14-11, 05-12 y #1076).

## 1. Regla de oro

En R16 local la pestaña puede contener datos clínicos en `sessionStorage` para navegar y recuperar una recarga. Una ficha recuperada no equivale a una visita exportada. Antes de ceder el puesto, usar **Terminar**. Al confirmar se descarta el trabajo sin exportar de esta pestaña y se avisa a las copias activas del mismo turno para que lo descarten también. Cancelar mantiene el trabajo. Los turnos independientes, el archivo de disco y el portapapeles quedan fuera del cierre.

En Reuma, Farmacia e Inicio, la señal de cierre usa BroadcastChannel y una clave aleatoria de sesión. No transmite datos del paciente. Sin receptor activo no hay garantía de entrega. Antes del relevo, comprobar todas las ventanas, incluidas las suspendidas o restauradas. Véase [PREP-08A.1](../ops/tramos/NEXUS-PREP-08A.1.md).

Al abrir una pestaña independiente desde cero hay que volver a elegir el profesional y cargar el Excel. No usar cerrar la ventana como garantía de borrado ante restauración de pestañas, duplicación o recuperación del navegador tras un fallo. La política del centro y la caducidad siguen pendientes.

La norma para datos de paciente es **sessionStorage, nunca localStorage**.
`localStorage` se usa solo para preferencias que no son datos de paciente.

## 2. El borrador de Reuma (#1076)

`modules/reumaBorrador.js` guarda el formulario en `sessionStorage`:

- Claves: `HubClinico_BorradorPrimeraVisita` y
  `HubClinico_BorradorSeguimiento`.
- Se exige el identificador aleatorio de turno creado al elegir el profesional. Nunca se restaura con otro turno, incluso si se repite el nombre. La última edición se intenta guardar al ocultar o abandonar la página. Un error de cuota se avisa mientras la página está disponible y se intenta retirar la copia desactualizada.
- En [REU-09.2A](../ops/tramos/REU-09.2A.md), F5 ofrece continuar o descartar una captura pendiente compatible, incluso sin CIP. Se comprueban turno, libro e identidad según el modo de entrada. En consulta de solo lectura, F5 vuelve al mismo acto verificable.
- `modules/reumaEnCurso.js` protege la visita en la pestaña. Con CIP se puede revisar la ficha de esa persona y volver a la visita. Sin CIP se bloquea la consulta. Cancelar un cambio de visita o de libro mantiene el borrador. El descarte requiere una decisión explícita.
- Guarda lo que el formulario ya tiene: campos, chips, biomarcadores,
  «Ninguna», homúnculo, líneas de tratamiento y las decisiones de medicación de la visita en curso.
- Los valores calculados y de solo lectura no se guardan: se recalculan al
  restaurar, disparando los mismos eventos que usaría el profesional.
- No infiere, no calcula ni decide nada clínico.

Se borra:

- al exportar con éxito;
- al confirmar «Nuevo paciente» en cualquiera de las visitas o al confirmar «Terminar»;
- al cambiar de paciente o al pulsar «empezar de cero» (las claves ligadas al
  paciente están en `PATIENT_BOUND_KEYS`, en `modules/reumaCurrentPatient.js`);
- al finalizar efectivamente la sesión de almacenamiento del navegador.

### Rectificar un CIP o abrir otra ficha

En las dos visitas, `modules/reumaIdentidad.js` fija el CIP al terminar la restauración y al confirmar la primera entrada. La referencia vive en memoria. Si el usuario edita un CIP ya fijado, se detienen el guardado del nuevo borrador y los botones de nota, fila y solicitud mientras se resuelve la diferencia.

- **Cancelar** devuelve el CIP anterior. Si el campo queda vacío hay que reponerlo o empezar una ficha nueva.
- **Rectificar** corresponde exclusivamente a la misma persona. Mantiene la visita, retira la autorización de copia anterior, desvincula el paciente seleccionado y exige generar otra vez la nota antes de copiar la fila.
- **Descartar y abrir ficha vacía** elimina el borrador y el contexto asociado antes de volver a la misma pantalla. Hay que introducir el CIP de la otra persona.

Al cambiar estos recorridos, probar las dos visitas con el libro abierto y un dato diferenciador. Comprobar la fila con la anchura del contrato de Excel cargado, el efecto de cancelar y el de recargar durante el cambio.

## 3. Qué más queda en la sesión

| Clave | Dónde | Qué es |
|---|---|---|
| `hubSelectedProfessional`, `nexus.reuma.turno` | `script.js` | Profesional de Reuma y turno de la pestaña. |
| `promueve.fh.profesional.sesion`, `HubClinico_LibroFarmacia` | Selector y módulo común FH | Nombre declarado y libro temporal. Ambos obligatorios también en demo. |
| `hubClinicoDB`, `hubClinicoDB_loadTime`, `hubClinicoDB_limited` | `modules/dataManager.js` | Copia de trabajo del Excel cargado en `sessionStorage`. |
| `HubClinico_PacienteActual` | `modules/reumaCurrentPatient.js` | Paciente actual de Reuma; el CIP no va en la URL (decisión 14-11). |
| `nexus.reuma.consulta` | `modules/reumaCurrentPatient.js` | Referencia temporal a un acto en el turno y libro activos. El enlace solo lleva una clave opaca. |
| `HubClinico_PrebiologicoActual` | `modules/prebiologicManager.js` | Estado prebiológico del paciente actual. |
| `promueve.fh.currentPatientPointer.v1` | `scripts/farmacia_common.js` | Puntero `{cip, patologia}` de Farmacia. |
| `promueve.fh.currentPatientSession.v1` | `scripts/farmacia_current_patient_session.js` | Envelope de sesión tras importar el Excel. |
| `promueve.fh.pendingSearch.v1` | `scripts/farmacia_common.js` | Aviso de búsqueda pendiente de un solo uso. |
| `nexusCimaEstado` | `modules/cimaSearch.js` / `scripts/farmacia_common.js` | Si CIMA respondió o se usó el respaldo. |
| `farmacia_drug_snapshot*` | `scripts/farmacia_common.js` | Instantáneas de fármacos de la sesión. |

`modules/dataManager.js` borra las claves antiguas de `localStorage`
(`hubClinicoDB`, `hubClinicoDB_loadTime`, `hubClinicoDB_limited`) cuando
intenta cargar la base de datos desde el almacenamiento, para no reutilizar
datos viejos.

## 4. Qué queda en `localStorage`

Solo preferencias de la aplicación:

- `nexus.paletaGraficos.v1`: paleta de gráficos elegida
  (`modules/paletaGraficos.js`).
- `hubClinico_debugMode`: modo de depuración (`modules/utils.js`).

No son datos de paciente. Si añades una clave nueva, pregúntate si contiene
CIP, nombre, NHC, `patient_id` o cualquier dato clínico: si la respuesta es sí,
no va en `localStorage`.

## 5. IndexedDB y caché

La autoridad de paciente en IndexedDB (G2) quedó abandonada el 26-10 y no se
fusiona; se conserva solo como referencia (`docs/DECISIONES.md`). No hay una base de datos persistente de pacientes en el navegador.

## 6. El check de datos en el navegador (#1037)

`tools/nexus_datos_navegador_browser_check.mjs` es una auditoría, no un
arreglo. Con un Excel sintético cargado recorre Reuma y Farmacia y vuelca las
claves de `localStorage`, `sessionStorage`, IndexedDB y Cache Storage en tres
momentos:

1. con la pestaña abierta;
2. tras recargar la misma pestaña;
3. tras cerrar la pestaña y abrir otra nueva en el mismo contexto.

Falla si, tras (2) o (3), queda en `localStorage`, IndexedDB o Cache Storage
algún valor con un CIP, nombre, NHC o `patient_id` sintético del Excel. En (2)
el `sessionStorage` con el Excel y el paciente actual es esperado y solo se
informa. En (3) una pestaña nueva tampoco debe ver datos de paciente en
`sessionStorage`.

Se ejecuta con Playwright disponible en el `PATH`:

```bash
npx --yes --package=playwright node tools/nexus_datos_navegador_browser_check.mjs
```

## 7. Trampas

- `sessionStorage` es por origen y por pestaña: una duplicada puede recibir una copia inicial.
  Después los cambios de datos son independientes. Navegar en la misma pestaña los conserva.
- Copiar el Excel o el borrador a `localStorage` «para no perderlo al cerrar»
  rompe la regla de privacidad y el check.
- Confirmar «Terminar» borra el borrador; no es un guardado clínico.
- Si el check de datos falla, no lo ajustes para que pase: primero averigua qué
  código escribió el dato y dónde.
- La conclusión de #1037 (05-12) está en la PR #1088, no en `docs/DECISIONES.md`:
  ningún dato de paciente en `localStorage`, IndexedDB ni Cache Storage (solo
  `hubSelectedProfessional`, que no es de paciente); el paciente vive en
  `sessionStorage` mientras la pestaña está abierta y una pestaña nueva no lo ve.

Siguiente: `07-decisiones.md`.

<a id="r27"></a>

## R27 · Fichas y transferencias de Farmacia

| Ámbito en la pestaña | Contenido y límite |
|---|---|
| `HubClinico_Prebiologic_fhManualDraft.` y nombre de pantalla | Datos de alta de Validación o Primera visita con la plantilla de continuidad, antes de disponer de paciente en el libro. El profesional decide si recuperarlos. La aplicación contrasta turno, carga de libro y CIP. No se crea una fila ni un paciente al restaurar. |
| `promueve.fh.currentPatientSession.v1` | Ficha existente y sus borradores por pantalla, paciente y generación. En Seguimiento se conservan también la selección y edición de líneas y la marca de fecha introducida. Una sugerencia no es una fecha registrada. |
| `fh-continuidad-demo-pendiente` | Una transferencia de la pestaña, separada del borrador de paciente. Protege la copia al cambiar de pantalla o de persona. Véanse la excepción de eventos adversos y el procedimiento de recuperación en el [capítulo 05](05-fronteras-exportacion.md#r27). |

En [el runtime](../../scripts/farmacia_patient_flow_runtime.js), distinguir el evento de restauración del mismo libro de una importación nueva. La recarga no equivale a empezar otro turno. Para recuperar un selector dependiente, crear primero las opciones válidas para su servicio. La [pantalla de Seguimiento](../../scripts/farmacia_seguimiento.js) recompone la línea antes de recalcular si se puede copiar.

Probar antes y después de indicar el CIP, con datos parciales, con una fecha introducida y con otra solo sugerida. Repetir tras cerrar el turno. Una nueva ficha no debe recuperar los datos de la anterior. La pestaña no es una copia de seguridad. La recuperación no cubre el cierre definitivo de la sesión, la pérdida del almacenamiento ni la edición simultánea desde otros equipos.

<a id="r28"></a>

## R28 · Identidad y filas del borrador de Validación

El runtime conserva su almacenamiento actual. En [Validación](../../scripts/farmacia_validacion.js), `serializeValidationDraftState` incluye el original de Enfermería, origen, servicio, referencia del pendiente, procedencia de la revisión y las filas de otros fármacos. `belongsToValidation` comprueba la correspondencia antes de restaurar. Si cambia el original o el acto de referencia, revisar la ficha de nuevo. Un borrador anterior sin identidad suficiente no se debe aplicar a otra solicitud.

`restoreOtherDrugs` comprueba los valores admitidos, fechas e identificadores únicos y conserva la secuencia. Si faltan filas o son ilegibles se avisa. Probar añadir tres, borrar la segunda, recargar, recuperar y añadir otra. Verificar que la primera y la tercera permanecen y que los identificadores no se reutilizan. Repetir tras cambiar solo el fármaco original en Enfermería y comprobar que no se recupera la decisión anterior.

## R29 · Aislar el borrador de Primera visita

Al reemplazar el CIP se invalida el contexto descartado. Tras F5 comprobar el CIP, el texto libre, los códigos visibles, la decisión aplicable y las respuestas restauradas. El borrador es provisional. La consulta del libro mantiene el autor del acto. Una edición no se puede copiar como si fuese el informe original ni crear una segunda visita. Al cambiar servicio, indicación o recogida de PROM, cancelar conserva las respuestas y aceptar el descarte las retira. La respuesta «No» de la pregunta 7 del DLQI requiere detalle o descarte expreso antes de copiar. Una EVA a cero registrada se diferencia de una EVA sin recoger.
