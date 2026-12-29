# REU-INT3 · Integración de las tres tandas de Reuma

29-12-2026. [Orden #1216](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/1216). Base publicada promueve/nexus-v4 en 8cd072909f32bda0decfbe9dd28e90bf176bf3f9. Rama feat/reuma-integracion-tres-tandas-20261229. La validación visual de Sil cubre las tres tandas acumuladas. Consultar el estado de la PR y de Pages para confirmar el despliegue.

## Alcance y mantenimiento

- REU-09.2B, 09.5 y 09.6. Analítica previa por tipo y fecha en Panel y Seguimiento, cuantificación de proteinuria solo en LES durante captura, medicación del acto seleccionado e indicadores con categoría y texto. El resumen de un acto no reconstruye episodios terapéuticos.
- Cabecera, cribado y navegación. CIP obligatorio para recuperar una historia. Nombre opcional en listado, búsqueda y seguimiento. Se conserva la comprobación de pertenencia al libro. Un HLA-B27 histórico inequívoco se muestra sin registrar una nueva determinación. VHB resumen, VHC, VIH, IGRA y Mantoux son controles independientes. La búsqueda lateral permite cambiar de paciente con protección del borrador. Copia directa cuando es posible y alternativa manual al fallar.
- REU-10, 11, 12 y 13. Usar los mismos controles en captura y consulta. Los módulos reumaLesVisita y reumaSjogrenVisita construyen y recuperan los campos específicos. reumaDistribucion organiza los controles existentes. reumaConsulta restaura el acto cerrado y script_seguimiento separa referencia de nueva captura. No duplicar formularios. En LES se distingue brote intercurrente de actual y antecedentes de exploración. El daño anterior se referencia por su fecha histórica o la visita registrada. En Sjögren se separan síntomas, ESSPRI, actividad, pruebas por ojo y finalidad de la medicación.
- [Plantilla de revisión](../../../data/ReumaNEXus_REU13_REVISION.xlsx). Usar solo datos ficticios. Una fila por visita, pegada desde A en la siguiente fila libre de su hoja. El perfil provisional conserva las primeras 1.109 posiciones y añade 10 de cribado, 18 de finalidad y 71 de detalle de visita. Las dos columnas retiradas de la captura de daño se conservan para lectura histórica. Antes de cambiar un campo revisar reuma_visit_profile, exportManager, formController, recuperación y cabeceras de las cinco hojas.

## Comprobaciones y límites

Pruebas dirigidas de lectura con y sin nombre, rechazo de CIP desconocido, vigencia de medicamentos por acto, categorías y salida estructurada. Comparar las 1.208 cabeceras con el perfil en cada hoja. Las vistas previas se probaron en Chromium con ejemplos sintéticos. Verificar versiones, mapa y control rápido antes de subir. Los controles de GitHub se aplican al commit final.

No cambia la interpretación de SLEDAI-2K. Cuando hay algún ítem marcado, el exportador actual trata como negativos los demás. Resolver la cobertura explícita en REU-11A antes del piloto. Quedan aparte Q19/Q20, REU-14 a 16, R15 de Excel, R30, prueba en Office de escritorio y revisión profesional. No se modifica Farmacia, Dermatología ni Enfermería. Para revertir, PR inversa de esta entrega conservando los libros y las ramas.
