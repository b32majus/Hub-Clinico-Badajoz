# REU-19B · TXT de historia clínica con datos incompletos (AR)

**Estado:** candidato privado en preparación. Sin push, issue, PR ni publicación. Base `6729929975a484669b262bea6de7b4e9baa0eac0`, rama `feat/reu-19b-privada`.

## Encargo
El TXT para pegar en la historia clínica de AR (primera visita y seguimiento) lleva todo lo recogido o actualizado en el acto, aunque falten datos o índices. R07 sigue abierto para Excel y solicitud FH.

## Contrato
- Solo la salida TXT deja de exigir los mínimos de AR (`validarCamposAR`). Se mantienen CIP, fecha, diagnóstico y las comprobaciones de cabecera, analítica, tratamiento y campos R17 (valores mal formados o líneas a medias).
- Excel (CSV) y solicitud FH conservan sus requisitos. El TXT no marca la visita como completa.
- Solo en AR se añaden al TXT: respuestas de HAQ (con sus ayudas) y de MDHAQ, con o sin total, criterios ACR/EULAR elegidos o a medias, rigidez matutina 0 y la segunda rigidez si difiere, y la casilla de consulta monográfica.
- CDAI/SDAI/DAS28 calculados sin articulaciones marcadas llevan «(sin articulaciones marcadas)». No cambia el cálculo.
- Sin cambios en XLSX, lectores, plantillas, modelo de medicación ni otras patologías.

## Coordinación
REU-09 (candidato antiguo sin commit) reservaba rutas de este tramo. Revisado en solo lectura, sin nada que importar. Sil autorizó retirar solo su reserva. Rama, worktree y cambios conservados.

## Límites
Sin CIP, el clic en TXT no copia nada y no muestra aviso (lo intercepta la protección de identidad, ya antes de este cambio). HAQ con menos de 6 categorías no tiene total.

## Reversión
Volver a la base. No hay cambios de datos ni de libros.
