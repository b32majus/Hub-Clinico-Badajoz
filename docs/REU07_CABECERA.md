# REU-07 · Cabecera, diagnósticos y biomarcadores

27 de diciembre de 2026 · [Issue #1188](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/1188) · Candidato de revisión sobre [#1184](https://github.com/b32majus/Hub-Clinico-Badajoz/pull/1184) en `0e4e515f`. Depende de #1180 y #1184 en ese orden. Sin integrar ni desplegar. [Plan y casos de prueba](ReumaNEXus_Plan_LES_Sjogren_R01.md) · [Perfil V2 y R30](REU06_CONTRATO_Y_R30.md).

## Cómo probarlo

Abre la rama de revisión y carga una copia de [ReumaNEXus_REU07_REVISION.xlsx](../data/ReumaNEXus_REU07_REVISION.xlsx) en la entrada de Reuma. Usa el profesional de ejemplo y datos sintéticos. Selecciona una patología en primera visita o seguimiento, indica la fecha y completa los campos obligatorios de esa ruta. Prueba a cambiar el secundario y la situación. Comprueba el código, copia la nota y luego la fila. Pega desde A en la primera fila libre de la hoja indicada. Guarda, cierra, vuelve a cargar, busca el CIP en el panel y abre seguimiento. La situación previa se consulta aparte. Una nueva medición exige una elección explícita.

## Contrato de la cabecera

Se conservan CIP, nombre, fecha, sexo, demás campos de identificación y permisos originales. En seguimiento el nombre sigue siendo de lectura. El centro conserva sus reglas de consulta monográfica. El diagnóstico primario gobierna el formulario, la hoja y la posición 580. Se conserva la tabla vigente, incluida la cautela sobre la codificación de EspA.

| Selección | Hoja | Valor esperado en 580 | Biomarcadores actuales |
| --- | --- | --- | --- |
| AR | AR | M06.9 | FR, anti-CCP, ANA |
| APs | APS | L40.50 | HLA-B27, FR, anti-CCP |
| EspA | ESPA | M45.9 | HLA-B27 |
| LES | LES | M32.9 | ANA |
| Sjögren | SJOGREN | M35.00 | ANA y FR |

- El secundario opcional (8) usa la lista del primario, excluye el actual y admite búsqueda por inicio de nombre con el teclado. «Otro diagnóstico documentado» admite literales ajenos a la lista, incluidos los históricos. El secundario carece de código derivado y no cambia la ruta. Al retirar «Otro» se borra su detalle.
- La situación admite vacío, «En estudio», «Diagnóstico conocido» y «Confirmado en esta visita». Es independiente del código. Cambiar de primario retira la situación, las selecciones de biomarcadores y el secundario si coincide. El recolector omite tratamientos previos específicos de psoriasis fuera de APs. Se conservan el componente terapéutico y sus decisiones.
- En seguimiento, los antecedentes de biomarcadores se muestran con fecha cuando consta. Los resultados nuevos usan las posiciones comunes de V2. Solo ANA positivo en LES o Sjögren permite título y patrón opcionales. Se guarda el detalle en 385 o 460, por ejemplo «1/160 · Moteado». Un cambio de signo limpia ambos. FR actual se registra en 10. Se mantiene la lectura de 461 para históricos y de detalles discordantes. No se asigna una muestra a partir de la fecha de visita.
- El panel muestra situación y secundario cuando constan. La nota y la solicitud de Farmacia incluyen la situación informada. Ausencia de secundario no afirma que no exista. No se infieren medicación, dosis ni validación.

## Dos perfiles separados

V2 conserva las 646 posiciones y desactiva el selector de situación con una explicación. La plantilla opcional `reuma-reu07.1` añade únicamente `Situacion_Diagnostica` en la posición 647 de cada una de las cinco hojas. La columna puede quedar vacía. El adaptador valida primero la fila V2 y después añade la celda. La inspección exige cabeceras compatibles y coherentes con la versión declarada, si existe. Rechaza mezclas de hojas V2 y ampliadas. Los formatos parciales compatibles de consulta no permiten copiar la fila. Los libros existentes permanecen intactos. El tamaño final de R09 sigue abierto.

## Comprobaciones y límites

- QA10 y QA18 en `tools/reuma_visit_profile_browser_check.mjs` y `tools/reuma_visit_profile_check.mjs`. Probar cinco patologías por dos visitas en cada perfil, cambio de ruta y de paciente en una fecha común, borrador tras F5, CIE, estado, detalle de ANA, ausencia de doble FR, solicitud de Farmacia y protección al cambiar de libro.
- Chromium automatizado con portapapeles real y datos sintéticos. Se inserta la fila con SheetJS, se escribe XLSX y se reabre en otra sesión de navegador. Se comprueban panel, seguimiento, exportación posterior sin repetir ANA, estadística de pacientes y consola. El recuento de pacientes no implica un nuevo indicador de situación.
- Verificación adicional en ambas visitas con teclado y anchos de 390, 683 y 1366 píxeles. 683 simula el ancho disponible al ampliar una ventana de 1366 al 200 %. Pendientes el zoom real, revisión humana con lector de pantalla y pegado, guardado y reapertura en Excel de escritorio. Sin validación clínica de piloto.
- La decisión implícita de R30, el rediseño R09 y la importación de analíticas siguen separados. Para retirar el candidato basta con mantenerlo sin integrar. Conservar los libros de ensayo separados y sus columnas al cambiar de versión.
