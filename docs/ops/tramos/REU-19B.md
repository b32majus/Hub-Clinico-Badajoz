# REU-19B · TXT de historia clínica con datos incompletos (AR)

**Estado:** candidato validado por Sil y autorizado para cierre. [Issue #1238](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/1238). Consultar issue para integración y publicación efectiva. Base `6729929975a484669b262bea6de7b4e9baa0eac0`, rama `feat/reu-19b-privada`.

## Encargo
El TXT para pegar en la historia clínica de AR (primera visita y seguimiento) lleva todo lo recogido o actualizado en el acto, aunque falten datos o índices. R07 sigue abierto para Excel y solicitud FH.

## Contrato
- Solo la salida TXT deja de exigir los mínimos de AR (`validarCamposAR`). Se mantienen CIP, fecha, diagnóstico y las comprobaciones de cabecera, analítica, tratamiento y campos R17 (valores mal formados o líneas a medias).
- Excel (CSV) y solicitud FH conservan sus requisitos. El TXT no marca la visita como completa.
- Solo en AR se añaden al TXT: respuestas de HAQ (con sus ayudas) y de MDHAQ, con o sin total, criterios ACR/EULAR elegidos o a medias, rigidez matutina 0 y la segunda rigidez si difiere.
- CDAI/SDAI/DAS28 calculados sin articulaciones marcadas llevan «(sin articulaciones marcadas)». No cambia el cálculo.
- Sin cambios en XLSX, lectores, plantillas, modelo de medicación ni otras patologías.

## Coordinación
REU-09 (candidato antiguo sin commit) reservaba rutas de este tramo. Revisado en solo lectura, sin nada que importar. Sil autorizó retirar solo su reserva. Rama, worktree y cambios conservados.

## Límites
Sin CIP, el clic en TXT no copia nada y no muestra aviso (lo intercepta la protección de identidad, ya antes de este cambio). HAQ con menos de 6 categorías no tiene total.

## Reversión
Volver a la base. No hay cambios de datos ni de libros.

## Evidencia y cierre
Sil valida el candidato revisado y autoriza issue, integración y una publicación única. Los dos recorridos AR con datos incompletos y la maqueta de informe de AR pasan, así como la integridad TXT→Excel (61/61). En Tailscale se comprobó copiar y pegar en ambas visitas. Los fallos de la batería de nota y de la prueba de aceptación congelada ya existían en la base; el arnés de esta última se corta también en la base. GLM no detectó pérdida de datos ni fuga hacia Excel/FH. Se retiró una línea inaplicable y se reconciliaron las decisiones, con sintaxis y versiones correctas. XLSX intactos. Sin validación clínica institucional ni Office. Fusión condicionada a controles GitHub y publicación efectiva comprobada en la issue. Conservar rama.
