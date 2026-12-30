# 04 — Añadir una columna al Excel de Reuma

Antes de cambiar una clave, consultar la [continuidad de ReumaNEXus](../reuma/CONTINUIDAD_REUMANEXUS.md) y comprobar todos los consumidores.

## Apertura y conservación · REU-18

La portada habitual conserva la entrada por libro y profesional. Para libros de 1 MiB o más, abre la sesión de volumen. También recurre a ella si la representación compacta inicial de R17 no cabe. Este umbral selecciona un lector, no limita el tamaño admitido. Las plantillas pequeñas conservan la carga directa. La sesión de volumen requiere un navegador de escritorio actual y la aplicación servida por HTTP o HTTPS.

El lector comprueba los datos del libro y reparte las hojas entre un máximo de tres workers. Los formatos XML que no admite pasan íntegros a SheetJS. La sesión temporal comprimida tiene un máximo de 4 MiB. Si no cabe, comprobar el aviso y no recortar la historia. Al recargar se reconstruyen los índices. El archivo se guarda fuera de la aplicación. Tras una nueva visita, pegar, guardar y seleccionar de nuevo el libro actualizado. Terminar cierra la sesión.

El [generador del diccionario](../../tools/reuma_diccionario_r17.cjs) se ejecuta con Node desde la raíz y escribe JSON por salida estándar. Contrasta las cabeceras de plantilla y demo e indica tipo, unidad documentada, origen y referencias en código. Una referencia no acredita visibilidad ni interpretación clínica. REU-21 incorpora 65 unidades y referencias de uso para 98 claves; mantiene pendientes C3/C4, incluidos los campos de Sjögren, según laboratorio. Las referencias nuevas se localizan por contenido al generar el JSON; no sustituyen la comprobación funcional. Ver [REU-21](../ops/tramos/REU-21.md). Mantener el texto original de DAPSA_Categoria. Ver [evidencia y límites](../ops/tramos/REU-18.md).

## Perfil R17 · referencia actual de la demo

[Plantilla](../../data/ReumaNEXus_R17.xlsx) · [Ejemplo sintético](../../data/ReumaNEXus_R17_DEMO.xlsx) · [Integración](../ops/tramos/REU-INT17.md)

[ART-03](../ops/tramos/REU-ART03.md) amplía solo APs de 724 a 802 columnas y conserva el orden original. Añade 40 localizaciones de dolor y 38 de tumefacción. Las caderas solo se registran en dolor. Usar DAPSA_NAD68 y DAPSA_NAT66 para los recuentos completos. NAD_Total y NAT_Total siguen representando las 28 articulaciones del subconjunto. No interpretar una exploración ausente como cero ni reconstruir localizaciones a partir del total. Usar el libro actualizado.

Modificar la hoja afectada en `modules/reumaR17.js`, su proyección en `modules/r17/puente.js` y los consumidores. Mantener la huella de cada cabecera en `tools/reuma_r17_check.cjs` conforme al contrato aprobado. Una fila por acto en la hoja del diagnóstico. El pegado comienza por A en la siguiente fila libre y requiere el orden canónico. El profesional debe guardar y volver a cargar su Excel. La aplicación no escribe directamente en el archivo.

[Eventos clínicos](../ops/tramos/REU-14E.md) lee únicamente «Sí» en Med_n_Efectos_Adversos y el detalle de esa línea. La fecha corresponde al acto.

Para medicación, revisar `adaptador2c.js`, `motor2a.js`, `formulario.js` y `historia.js` en modules/r17. Conservar Acto_ID, Acto_Anterior_ID y Episodio_ID para la reconstrucción. No mezclar filas de perfiles distintos. El resto de este capítulo describe formatos anteriores.

## Extensión de revisión REU-09.1 · #1210

La [plantilla de revisión](../../data/ReumaNEXus_REU091_REVISION.xlsx) conserva las 693 posiciones y añade el recuento de líneas, observaciones y 18 grupos de 23 celdas. La fila tiene 1.109 posiciones. El profesional pega una sola vez, en A de la siguiente fila de la hoja de diagnóstico. Las cinco hojas comparten cabeceras provisionales. Este formato permite probar el formulario mientras se rediseña el libro. No usarlo para datos reales.

La única definición del bloque es `modules/reumaMedicacionDatos.js`. Las claves Antes y Prescrito distinguen la pauta recibida de la resultante. Cada grupo identifica familia, decisión, adherencia, motivo, efectos y marca para Farmacia. No se serializa JSON clínico. Los campos de plan y cambio de la proyección interna anterior quedan vacíos. Los tratamientos previos recogidos en anamnesis siguen separados. La columna 624 mantiene su significado, Previo_Sistemico_Pauta_2.

En la última visita, cero líneas es distinto de un recuento ausente. Una fila estructurada incoherente bloquea la exportación. La copia tampoco se permite si se excede la capacidad. Los libros de demostración previos permiten recuperar las líneas estructuradas Trat_* y, ante cambio explícito, Cambio_*. No se interpreta texto libre. No se acredita el inicio, la dispensación ni la recepción de un aviso mediante una prescripción. La prueba con SheetJS no acredita el pegado en Office.

Responde a: «me piden un dato nuevo en el Excel de Reuma, ¿qué toco?».
Fuentes: `docs/ORDEN_COLUMNAS_EXCEL_REUMA_V2.md`,
`docs/CONTRATO_DATOS_REUMA_V2.md`, `modules/exportManager.js`,
`modules/formController.js`, `primera_visita.html`, `seguimiento.html`,
`docs/DECISIONES.md` (fila de #1064) y los checks que fijan el total.

## 1. El contrato, en una frase

Las cinco hojas clínicas (`ESPA`, `APS`, `AR`, `LES`, `SJOGREN`) comparten el
mismo orden de columnas. El total vigente es **646 columnas por hoja**
(`docs/ORDEN_COLUMNAS_EXCEL_REUMA_V2.md` §1). El flujo es: rellenar en Nexus,
exportar una fila TSV y pegarla una sola vez en la hoja de la patología.

El orden no es negociable: las primeras 321 columnas son el bloque histórico y
no se renombran, reordenan ni desplazan. Lo nuevo se añade **al final**.

## 2. Dónde vive el número

| Fichero | Qué hace |
|---|---|
| `docs/ORDEN_COLUMNAS_EXCEL_REUMA_V2.md` | Orden exacto por posición. Es la autoridad del orden. |
| `docs/CONTRATO_DATOS_REUMA_V2.md` | Contrato de datos y resumen de bloques nuevos. |
| `modules/exportManager.js` | Constante `FINAL_V2_EXPORT_COLUMN_COUNT`, cabeceras y construcción de la fila. |
| `modules/formController.js` | Recoge los campos del formulario en el objeto `datos`. |
| `primera_visita.html`, `seguimiento.html` | Campos visibles que rellena el profesional. |

En `modules/exportManager.js`:

- `FINAL_V2_EXPORT_COLUMN_COUNT` es el total (hoy `646`).
- Las cabeceras se agrupan por bloques (`COMMON_V2_HEADERS`, `PAUTA_V2_HEADERS`,
  `CAPTURA_2C_HEADERS`, `CODIGO_CIE10_HEADERS`, `EDAD_BASFI_HEADERS`,
  `LIPIDOS_HEADERS`…).
- Todas las patologías y tipos de visita salen del mismo generador por número
  de columna: `generarFilaCSV_Base` y `buildExtendedColumns`. Lo vigila
  `tools/reuma_export_generador_unico_check.mjs`.
- `validateExportRowLength` solo avisa por consola si la fila no mide el total;
  no es el oráculo. El oráculo real es
  `tools/reuma_export_acceptance_check.mjs`.

## 3. El caso real #1064 (colesterol y triglicéridos)

La decisión está en `docs/DECISIONES.md` (05-12): dos campos junto a PCR y VSG,
en mg/dL, sin selector de unidad, en las 5 patologías y en Primera visita y
Seguimiento. Vacío = celda vacía y nada en la nota TXT; no se calcula nada a
partir de ellos. El Excel pasa de 592 a 594 columnas.

Desde #1069: 618 columnas (via de las seis lineas del plan y del cambio e induccion de los biologicos). Desde #1063: 619 (`Codigo_Consulta`, consulta monografica del centro). Desde #1146: 646 (via, pauta y otra pauta de los tratamientos previos, `PREVIO_VIA_PAUTA_HEADERS`; sin induccion).

Ficheros que tocó:

| Fichero | Cambio |
|---|---|
| `docs/ORDEN_COLUMNAS_EXCEL_REUMA_V2.md` §3.10 | Filas 593 `Colesterol_Total` y 594 `Trigliceridos`; total 594. |
| `docs/CONTRATO_DATOS_REUMA_V2.md` punto 42 | Resumen del bloque y regla de vacío. |
| `modules/exportManager.js` | `LIPIDOS_HEADERS`, bloque `buildLipidosColumns`, total 594 y nota TXT. |
| `modules/formController.js` | Recogida de los dos campos. |
| `primera_visita.html`, `seguimiento.html` | Campos `colesterolTotal` y triglicéridos con `nx-campo`. |
| `tools/reuma_lipidos_browser_check.mjs` | Interacción real de los campos. |
| `tools/reuma_nota_txt_estructura_browser_check.mjs` | La nota TXT los enseña con PCR/VSG. |
| `tools/reuma_borrador_f5_browser_check.mjs` | El borrador los restaura. |
| `tools/reuma_export_acceptance_check.mjs` | El oráculo pasa a 594. |

## 4. Receta para una columna nueva

1. **Decisión y documentos.** La decisión clínica la toma Sil y se registra en
   `docs/DECISIONES.md`. Añade la sección en
   `docs/ORDEN_COLUMNAS_EXCEL_REUMA_V2.md` con posición y nombre exacto, y
   actualiza el total y el resumen de `docs/CONTRATO_DATOS_REUMA_V2.md`.
2. **Elige posición al final.** Salvo decisión expresa, la columna nueva va
   después de la última. Insertar en medio desplaza lector, Excel de
   demostración y decenas de checks.
3. **Cabecera y total.** Añade el nombre a la lista de cabeceras del bloque que
   corresponda en `modules/exportManager.js` y sube
   `FINAL_V2_EXPORT_COLUMN_COUNT`.
4. **Construcción.** Añade el valor en el builder del bloque y respeta el orden
   de `buildExtendedColumns`. Ausente se queda vacío: no `0`, no `NO`, no
   `NA` salvo que el contrato lo diga para esa patología.
5. **Recogida.** `modules/formController.js` debe leer el campo del formulario
   y meterlo en `datos`. Si el campo no existe en una visita, no lo inventes.
6. **Pantalla.** Añade el campo en `primera_visita.html` y/o
   `seguimiento.html` con las piezas del sistema de diseño (`nx-campo`), no con
   estilos en línea.
7. **Nota TXT.** Si el dato debe salir en la nota clínica, cámbiala en
   `generarNotaClinica` (`modules/exportManager.js`). Si no, no la toques.
8. **Checks.** Actualiza el oráculo de exportación y añade o ajusta el check
   focal de navegador. Ejecuta solo los que nombren la columna, el fichero o la
   pantalla.
9. **Cierra.** La documentación va en la misma PR que el código.

## 5. Encontrar los checks que fijan el total

```bash
grep -l "594" tools/*.mjs tools/*.js
```

Cuidado: el número también aparece como número de issue (`#594`) o como valor
de estilo. Confirma el contexto antes de tocar un fichero. Los checks de
Reuma que de verdad cuentan columnas suelen decir `FINAL_V2_EXPORT_COLUMN_COUNT`,
`594 fields` o `columnCount === 594`.

## 6. Trampas

- **Cabecera del contrato:** corregida el 07-12 (decía «534 columnas»; son 618).
  Si añades columnas, actualiza la cabecera y el punto 25 de
  `docs/CONTRATO_DATOS_REUMA_V2.md` además del punto numerado nuevo.
  Para el orden exacto manda `ORDEN_COLUMNAS`.
- **No muevas las columnas 322-364** aunque estén siempre a `ND`: quitarlas
  desplaza todo lo demás (`docs/DECISIONES.md`, 04-12).
- **El aviso de longitud no es un test:** `validateExportRowLength` solo escribe
  en consola; el veredicto lo da `tools/reuma_export_acceptance_check.mjs`.
- **Las 5 patologías y las 2 visitas:** un cambio en un generador puede dejar
  una combinación en blanco. El check de generador único existe por eso.
- **La fila va por la frontera:** no entregues la fila por una ruta nueva sin
  pasar por `modules/reuma_export_boundary.js` (capítulo 05).

Siguiente: `05-fronteras-exportacion.md`.
