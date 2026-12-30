# REU-21 · Circuito interprofesional y preparación de piloto

Candidato privado, base `4790296a3fabad77dfe2f6fd0f869d09105e8818`. Ejecución inicial REU-21 en T3 sin cambios de aplicación; REU-21D integra exclusivamente documentación del diccionario y actualización de pruebas. Sil valida y autoriza cierre, issue [#1244](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/1244). Consultar la issue para integración y publicación. No equivale a validación clínica.

## A · Reuma → Farmacia Hospitalaria (F05)
Desde cualquiera de las cinco patologías se genera texto de solicitud FH con selección expresa de Inicio/Switch/Discontinuación, datos de visita y tratamiento registrados. La salida se copia manualmente a la historia clínica; Farmacia no importa ese texto ni devuelve datos a Reuma automáticamente. Su profesional transcribe los datos desde la solicitud médica en Validación. No inferir pautas ni estados.

| Patología | Información de actividad actualmente en solicitud FH | Ejemplos no incluidos en la solicitud FH |
|---|---|---|
| AR | DAS28 PCR/VSG, CDAI, SDAI, RAPID3, PCR/VSG, EVA médica | HAQ/MDHAQ, ACR, rigidez |
| APs | DAPSA, PASI, BSA, LEI, HAQ, RAPID3, PCR/VSG | MDA, entesitis, dactilitis |
| EspA | BASDAI, ASDAS, EVA global/dolor, PCR/VSG | BASFI |
| LES | SLEDAI-2K, SDI, prednisona, brote, manifestaciones, anti-DNA, C3/C4, PCR | proteinuria, sedimento, creatinina, otros anticuerpos |
| Sjögren | ESSPRI, ESSDAI, EVA sequedad, manifestaciones, riesgo linfoma, anti-Ro/La, Schirmer, PCR | complemento, biopsia, crioglobulinas, tinción, flujo, ecografía |

Generador real probado para las cinco patologías por T3. Navegador: AR sin índices con Inicio explícito validó 8/8 (sin selección no copia; dosis/vía/pauta exactas, sin índices inventados); prueba existente LES reutilizada. Quedan sin evidencia de navegador en APs/EspA/Sjögren y sin verificación de recepción/transcripción por FH. Consultar a FH qué datos adicionales necesita, sin exigir toda la nota clínica en la solicitud ni bloquear el acto.

## B · Reuma, Enfermería, Medicina Preventiva y Farmacia (F08/C01/F16/F17)
- Reuma recoge los estados independientes de Analítica y Medicina Preventiva y las observaciones; exporta ambos estados y observaciones, recupera los estados en seguimiento (observación pertenece al acto). Confirmar si los profesionales necesitan consultar la observación previa en ese recorrido.
- El prototipo de Enfermería revisado no persiste ni transmite a Reuma; Farmacia tiene un circuito de lectura de su propio Excel de Enfermería, que no recibe datos de Reuma por esta vía. Preventiva carece de módulo. No presentar esto como intercambio conectado.
- Existen cuestionarios compartidos entre Reuma y FH; Enfermería conserva copias propias. Decidir con el equipo responsables, entrega/devolución y procedencia por instrumento. No automatizar estados clínicos ni ampliar capturas sin acuerdo.

## C · Diccionario R17 y prueba de Office
Generador: `node tools/reuma_diccionario_r17.cjs`. 1.069 claves / 3.486 posiciones, cabeceras R17 exactas cotejadas con plantilla y demo (AR 652, APs 802, EspA 661, LES 692, Sjögren 679). 65 unidades anteriormente sin documentación incorporadas y 98 referencias de uso documentadas por campo/grupo. Estas referencias acreditan presencia en código, no QA individual o interpretación clínica. Anclas por contenido, no números de línea fijos: si desaparece la fuente se señala la incertidumbre sin inventar el metadato. Cuatro unidades realmente pendientes: C3, C4 y sus campos específicos de Sjögren, dependientes del laboratorio; los dos últimos no se contabilizaban como unidad ausente originalmente por su tipo de transporte Literal. No cambiar el tipo ni el Excel. PASI en primera visita APs: T3 señala ausencia del control utilizado por seguimiento; no se ha validado aquí como defecto de producto ni modificado el formulario. Revisar necesidad con el servicio si corresponde.

Office de escritorio: **pendiente de ejecutar por hospital**, con copias sintéticas, no los originales.
1. Pegar una fila desde A, comprobar orden y ancho de hoja, guardar y reabrir.
2. CIP textual con ceros iniciales, rechazo de CIP vacío/numérico, valores vacíos y cero.
3. Fechas de visita/muestra y unidades explícitas; preservar C3/C4 y PCR según laboratorio, sin inferir.
4. Recargar, consultar por CIP y contrastar medicación/índices/historia y agregados; comprobar volumen en su entorno según protocolo. Reutilizar evidencia de REU-15 y REU-18, no declararla prueba Office.

## Evidencia dirigida REU-21D
- Generador y comparación con base: cabeceras, claves, posiciones, tipos, origen y notas conservados. 67 unidades sin documentar inicialmente; 65 documentadas y dos adicionales reconocidas como dependientes del centro (cuatro pendientes reales), 98 usos con referencias documentales; sin cambios de XLSX.
- AR primera visita y seguimiento: navegador con R17; TXT parcial y completo, CDAI ausente sin recuentos, selección FH ausente no copia, BBDD entrega fila canónica AR, índices ausentes se conservan vacíos.
- Prebiológico: 43/43 en navegador, incluido F5 con «Continuar visita» y descarte explícito de borrador, sin arrastre.
- Una comprobación adicional de notas en candidato intermedio (fixture común R17) obtuvo 13/22; se aisló R17 para los dos casos modificados. Los dos fallos representativos de LES y Sjögren se reproducen en la base publicada (expectativas de sección/título). Los restantes no se investigaron en la base; no se declara suite de notas completa verde.
- Pruebas existentes positivas de REU-21 A y validaciones anteriores REU-15/18/19/20 reutilizadas. No se repite benchmark ni se declara circuito externo validado. No cambia el programa ni el diseño de pantalla.

## Pendientes para profesionales
Confirmar mínimos útiles de la solicitud FH y responsables de registro/validación/consulta prebiológica; cotejar unidades de los centros y ejecutar Office. R10 sigue esperando catálogo de RX/RMN de Candelaria. REU-22 es independiente de estas validaciones externas. Cierre autorizado por Sil; la integración, publicación y sincronización se verifican en la issue #1244.
