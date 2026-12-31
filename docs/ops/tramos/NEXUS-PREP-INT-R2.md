# NEXUS-PREP-INT-R2 · publicación de PREP-04A y 06A/B/C

Misma autorización, base 3223ac8e, alcance, exclusiones, criterios y reversión que [NEXUS-PREP-INT](NEXUS-PREP-INT.md). R1 se detuvo antes de crear issue o commit por el solapamiento del listado de CI con Derma. Se mantiene la lista publicada y se incorpora la prueba completa de compatibilidad a reuma_cdn_sri_check.mjs. Sin cambios en los recursos de aplicación respecto al candidato validado. Se conserva la única regeneración de caché. Entrega por NEXUS-OPS con conservación de ramas y Excel intactos.

### Revisión del catálogo tras el control central de la PR #1257

El lector 0.20.3 representa tres saltos internos de la fila 11796 del catálogo CIMA con LF. La copia JSON aún usaba CRLF. Se ajustan exclusivamente esos tres saltos en dosis_presentacion, sin modificar texto, estructura, orden, Excel, generador ni pruebas. Comparación estricta de las dos hojas y todas las columnas exportadas superada, 6/6. Sin cambio en el contrato de catálogo ni en BIFIMED. Verificar adicionalmente el JSON servido tras Pages.
