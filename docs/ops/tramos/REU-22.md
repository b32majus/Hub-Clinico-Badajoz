# REU-22 · Resultados clínicos y seguimiento asistencial

**Estado:** candidato validado por Sil, autorizado para integración (#1246). **Fecha:** 31/12/2026. **Base reconciliada:** `promueve/nexus-v4` @ `915b7381`; origen `4790296a`. Alcance parcial de E05/E08 (#1046) y C05.

- **Objetivo.** En Estadísticas, dos perspectivas sobre los mismos filtros: «Resultados clínicos» (lo ya publicado más evolución de un instrumento) y «Seguimiento asistencial» (cobertura por instrumento con los plazos de `reumaRecordatorios`), y un «Informe de servicio» agregado e imprimible.
- **Piezas.** `modules/reumaEvolucion.js`, `reumaCobertura.js`, `reumaInforme.js`; lectura por columnas en `dataManager.recorrerVisitasCohorte` y `reumaMemoria.proyectar`.
- **Reglas.** Un valor por persona e intervalo (el más reciente; misma fecha, la última fila). La comparación primera/última exige dos fechas distintas. DAS28 y ASDAS por PCR y VSG van separados. El seguimiento es siempre a hoy: los filtros actúan sobre la última visita y no permiten un corte histórico fiable. Sin cortes ni categorías nuevas.
- **No toca.** XLSX, contrato R17, exportaciones (CSV incluido), Farmacia, recordatorios individuales.
- **Límites.** Los filtros de fecha eligen personas por su última visita (semántica vigente). El informe declara «Datos sintéticos de demostración»: revisar antes de un piloto. Impresión PDF comprobada en ruta directa con datos sintéticos; diálogo del navegador de escritorio, impresión desde marco y Office de escritorio pendientes.
- **Reversión.** Conservar A y rama candidata; revertir la PR si se integra.

## REU-22D · Indicadores fijos y gráficos

Decisiones de Sil (30-12): tarjetas fijas por patología (CDAI, DAPSA y MDA, ASDAS-PCR, SLEDAI-2K, ESSDAI) con su PRO (RAPID3, BASFI, EVA fatiga, ESSPRI), independientes del selector. RAPID3, ESSPRI, SLEDAI-2K, SLICC, PCR, VSG y dosis no se convierten en remisión ni actividad. PNG desde agregados (`modules/reumaGraficoPng.js`). El informe usa las mismas cifras.

## REU-22E/F · Diseño y medicación vigente

Sil validó visualmente el candidato. Gráficos: frecuencia horizontal de innovadores; donut por familia (sistémicos, FAME convencional, biológicos/dirigidos), comorbilidades positivas y dispersión por índices; tabla conserva filtros, orden y paginación. Motor R17 a hoy; deduplicación ficha × fármaco; familia registrada, sin inferir por nombre. Ausencia de historial y fallo de lectura no equivalen a cero; locales fuera del donut, explicitados aparte. KPI, gráficos, tabla e informe comparten agregado; CSV conserva tratamiento registrado.

**QA:** 33 comprobaciones focales, 37 de navegador, revisión GLM apta; recorrido por dos libros sintéticos, filtro AR, informe y consola sin errores. PDF de 3 páginas confirma 3/4 con innovadores y 10 fármacos-ficha (3/3/4). Medidas en navegador del VPS vía Tailscale: inicio 706 ms, carga libro 371 ms, acceso 120 ms, Estadísticas 644 ms, retorno 1.280 ms. No representa latencia del cliente remoto; prueba anterior de limpiar único filtro de patología falla también en A, registrada sin cambio. Excel existentes intactos.
