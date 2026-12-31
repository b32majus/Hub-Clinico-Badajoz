# NEXUS-PREP-04A · SheetJS y lectura R17

31/12/2026 · GO privado de Sil. Base promueve/nexus-v4 en 21a32af52a785498f7ca291621ed63d4ab58f488, GitHub y VPS cotejados, rama private/nexus-prep-04a-311226 limpia al reservar. Kanban no verificable por read:project. Protocolo TRABAJO_PARALELO. Sin cambios en Excel, datos reales, infraestructura ni circuitos clínicos. Sin commit, push, PR, integración o publicación. Reversión mediante exclusión del candidato privado, sin tocar las demás ramas.

## Alcance y aceptación

T03, #715 como antecedente. Actualizar distribución local, manifiesto, lector compatible, referencias de caché, prueba de versión y documentación.

Aceptar si procedencia contrastada, cinco hojas, fechas y estructura preservadas, Farmacia y lector Reuma comprobados, sin dependencia externa en ejecución.

## Candidato y revisión del 31/12

La copia oficial completa 0.20.3 (951904 bytes, SHA-256 cc015130aa8521e7f088f88898eba949ccdcbfb38df0bd129b44b7273c3a6f41) coincidió con dist del paquete oficial y con el artefacto de contraste npm @e965/xlsx 0.20.3. Se distribuye solo el JS oficial. Se mantiene la licencia Apache-2.0 y la atribución. Ver [origen](../../../vendor/sheetjs/README.md) y [manifiesto](../../../vendor/MANIFEST.json). Cambio motivado por CVE-2023-30533 y CVE-2024-22363. No implica certificación de ausencia de otros riesgos.

Se reutiliza inspeccionar en modules/reumaR17.js. Lee !data y la matriz anterior en el recorrido denso del worker, sin modificar la lectura dispersa. El consumo libera las filas que ya leyó el worker dedicado, igual que antes. No reutilizar esa misma matriz tras inspeccionar. Los tres cargadores locales y los dos workers se revisaron para evitar reutilización de versiones antiguas. Los HTML y referencias generadas se limitan a versiones de recursos. El nuevo check cubre el cambio de representación que no verificaba reuma_r17_check.cjs.

## Evidencias en la copia privada

- reuma_cdn_sri_check y nexus_sin_externos_check (3/3) correctos. Manifiesto y licencias conservados. reuma_r17_check.cjs pasó las cinco huellas, diez actos, reordenación, fechas y rechazos.
- TZ=Europe/Madrid node tools/nexus_sheetjs_compat_check.mjs pasó con las cinco hojas, fechas civiles de enero y julio, sistemas 1900 y 1904, identificación textual con ceros, vacío frente a cero, lectura densa y dispersa y rechazo de fórmula y cabecera inválida. Libros de prueba solo en memoria.
- Comparación en Chromium del worker real con el protocolo de respaldo (plano nulo) sobre R17 DEMO. Se descompactó el formato de sesión antes de comparar con las filas, ya que el contenedor serializado tiene otra estructura. Las 15 visitas, tres por hoja, coinciden campo a campo con lectura dispersa 0.20.3 y densa 0.18.5.
- Apertura por controles de Reuma y Farmacia con sus libros demo y terceros bloqueados. Se comprobó XLSX.version antes y después. Capturas de Inicio FH idénticas. En Reuma la diferencia queda en la zona del buscador y estado de carga, con el mismo texto y resultado visual. Evidencia temporal fuera de Git en el VPS, /tmp/prep04-antes-ZaKQECQm y /tmp/prep04-despues-KKjC4eFM.
- farmacia_export_v2_parallel_activation_browser_check pasó el reintento de la misma fila de 168 posiciones. nexus_catalogo_perezoso_browser_check 9/9, caída y retorno de CIMA simulados. Sin pruebas de explotación ni datos reales. No se repitió la batería general ni se midió el rendimiento con 100000 visitas. Queda fuera de esta prueba Office corporativo.

## Dependencia de integración pendiente

La reserva FH-30B incluye farmacia_seguimiento.html. No se ha editado esa ruta en el candidato. El verificador de versiones detecta exclusivamente esa página pendiente. En una copia temporal de los recursos de la base se ejecutó node tools/nexus_version_check.mjs --write y se verificaron las 22 entradas y 222 recursos. Se incorporaron al worktree solo las referencias reservadas. Con la página regenerada servida temporalmente a Chromium, se ofrecieron URL antiguas simuladas y se bloqueó el JSON del catálogo. La comprobación técnica de Seguimiento cargó XLSX 0.20.3 desde la URL nueva, sin peticiones a la anterior, y el catálogo informó fuente excel. No se ha probado el candidato funcional privado de FH-30B.

Antes de integrar, acordar la ruta con FH-30B, tomar la versión vigente de la página, regenerar las referencias sobre la base conjunta y comprobar versión y respaldo sin sustitución temporal. No copiar el HTML de la prueba sobre el de Farmacia. Mantener el candidato privado hasta entonces. No se ha autorizado modificar #715 ni publicar.
