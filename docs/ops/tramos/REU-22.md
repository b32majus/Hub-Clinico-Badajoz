# REU-22 · Resultados clínicos y seguimiento asistencial

**Estado:** candidato privado (etapa `código`), sin publicar. **Fecha:** 30/12/2026. **Base:** `promueve/nexus-v4` @ `4790296a`. Alcance parcial de E05/E08 (#1046) y C05.

- **Objetivo.** En Estadísticas, dos perspectivas sobre los mismos filtros: «Resultados clínicos» (lo ya publicado más evolución de un instrumento) y «Seguimiento asistencial» (cobertura por instrumento con los plazos de `reumaRecordatorios`), y un «Informe de servicio» agregado e imprimible.
- **Piezas.** `modules/reumaEvolucion.js`, `reumaCobertura.js`, `reumaInforme.js`; lectura por columnas en `dataManager.recorrerVisitasCohorte` y `reumaMemoria.proyectar`.
- **Reglas.** Un valor por persona e intervalo (el más reciente; misma fecha, la última fila). La comparación primera/última exige dos fechas distintas. DAS28 y ASDAS por PCR y VSG van separados. El seguimiento es siempre a hoy: los filtros actúan sobre la última visita y no permiten un corte histórico fiable. Sin cortes ni categorías nuevas.
- **No toca.** XLSX, contrato R17, exportaciones (CSV incluido), Farmacia, recordatorios individuales.
- **Límites.** Los filtros de fecha eligen personas por su última visita (semántica vigente). El informe declara «Datos sintéticos de demostración»: revisar antes de un piloto. Impresión desde la sesión con marco y Office de escritorio sin comprobar.
- **Reversión.** Abandonar la rama `feat/reu-22-privada`.

## REU-22D · Indicadores fijos y gráficos

Decisiones de Sil (30-12): tarjetas fijas por patología (CDAI, DAPSA y MDA, ASDAS-PCR, SLEDAI-2K, ESSDAI) con su PRO (RAPID3, BASFI, EVA fatiga, ESSPRI), independientes del selector. RAPID3, ESSPRI, SLEDAI-2K, SLICC, PCR, VSG y dosis no se convierten en remisión ni actividad. PNG desde agregados (`modules/reumaGraficoPng.js`). El informe usa las mismas cifras.
