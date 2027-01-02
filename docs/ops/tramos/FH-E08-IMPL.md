# FH-E08 · implementación privada · 02-01-2027
Sil aprueba E08.2 R02 y ZIP, exclusivamente candidato privado. Base 3c3afb6560851510fecab6a202c18f850db89df0 (actualización CIMA ajena, incluida sin cambios). Consultados E08.1/E08.2 en worktree docs/fh-e08-r01-010127, índice, WO, reservas, contrato #773. Rutas reservadas: pantalla Estadísticas, JS de pantalla, módulo puro, prueba focal y esta WO. NO TOCA Excel, catálogo, formularios, lectores, CSV existente, otras ramas, publicación. Proyección desde fuente activa y pacientes filtrados; ZIP local, identidad opaca, minimización, cobertura, colecciones y parciales. Reversión: conservar worktree aislado, retirar preview; no PR/push/merge. QA: test focal de cardinalidad, referencias y ZIP y navegador sintético de descarga. Publicación exige autorización posterior.

## Resultado privado
- Implementado botón «Exportar longitudinal» en Estadísticas, conservando el CSV anterior. ZIP: ocho tablas relacionadas, diccionario, mapa de 168 campos de origen y LEEME.
- QA focal con libro mixto sintético generado en memoria: 3 pacientes, 6 actos, 7 filas principales, 4 episodios, 5 observaciones, 3 evaluaciones, 2 PROMs (cero y parcial), exclusión de identidad directa, referencias y cohorte filtrada. Demo: registros independientes conservados explícitamente sin enlace inferido.
- ZIP íntegro (zipfile); navegador Chromium conectado al candidato Tailscale: acceso con profesional y libro sintético por los controles soportados, navegación a Estadísticas, modal y descarga ZIP real, sin excepciones JS observadas. No se repite una auditoría general.
- Excel: sin diff; hash plantilla 0c4f4bcba2fa534d852b42506bc6fcac2ea11335721441df2f66a12c469fdc67 idéntico. Sin publicación ni mutación GitHub. Reserva mantenida hasta validación.
- Cobertura: no se inventan enlaces en demo/legado. El paquete derivado minimiza texto narrativo del libro, no equivale a anonimización ni sustituye un expediente clínico. 
- Preview privada: http://100.69.162.16:18562/farmacia_index.html

## GO de publicación (02-01-2027)
Sil valida E08.2 y autoriza ciclo completo NEXUS-OPS. Se añade trazabilidad al índice y WO, y se regenera automáticamente el mapa de dependencias (una entrada). Publicación sujeta a secuenciar la reserva de ese mapa con DRET-BC; no se modifican sus archivos ni su trabajo.
- Sil confirma que no existen Excel históricos reales: se está preparando la primera versión. Las declaraciones sintéticas sin enlace solo demuestran un fallo seguro ante información incompleta; no hay migración ni pérdida de datos reales.
- Turno de publicación autorizado. Se transfiere exclusivamente la reserva del mapa generado de dependencias desde DRET-BC a FH-E08-IMPL; el mapa en DRET-BC estaba limpio. Derma conserva su worktree y resta de rutas; debe regenerar el mapa desde la base publicada cuando integre. Copias de las reservas previas en encargos/FH-E08-IMPL del VPS.
