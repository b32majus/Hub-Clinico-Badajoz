# ENF-04.2 y 04.3 · Historia y ficha de Enfermería

[Issue #1198](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/1198). Base inicial 6100c09 descartada sin cambios al avanzar NEXUS-INT-01. Nueva base verificada 911bf8e8a91a069f3c2ca446ede700409ce14053 en promueve/nexus-v4. Rama feat/enf-longitudinal-1198 limpia al reservar. Control de identidad limitado a la ficha sintética.

- Objetivo. Consultar episodios, contactos, mediciones, tareas y fuentes sin duplicar la captura. Conservar versiones y titular hasta aceptación.
- Rutas. enfermeria/, tools/enf_longitudinal_browser_check.mjs, esta ficha y docs/manual-tecnico/09-dependencias.md generado por el versionador.
- Exclusiones. Sin Excel, comunicaciones, persistencia, piloto ni cambios de módulos vecinos. Los ejemplos no representan protocolos locales.
- Riesgo. Vinculación errónea o sobreescritura. Comprobar centro, identidad, patología, episodio y versión. No combinar por código de paciente.
- Validación. Cinco historias en tres centros, recorridos desde preconsulta, negativas de vínculo, móvil, navegadores con prefijo, versiones, mapas y control rápido en limpio.
- Reversión. Retirar la PR sin modificar la base. Conservar la rama. Issue aprobada y en curso. Commits por finalidad, push de una rama y PR borrador. Sin fusión ni publicación.

## Recorrido de revisión

Desde Enfermería, abrir Ficha longitudinal y elegir uno de los cinco casos. La primera apertura carga ocho contactos sintéticos de dos episodios en la pestaña. Cambiar de episodio en Historia, abrir un origen en Evolución y actualizar una tarea desde el resumen de su contacto. Repetir con Preconsulta o Seguimiento, cargar el ejemplo, incorporarlo y abrir Ficha longitudinal desde el resumen. El vínculo exige confirmación. Una sesión educativa incorporada al contacto se ve en su evolución.

Se utilizan fechas y pestañas comunes, el registro de ENF-04.1 y el soporte de pruebas de Farmacia. Las mediciones son ejemplos independientes. El resumen de antecedentes conserva las fuentes originales, sin calcular un tratamiento vigente. No se conectan sesiones clínicas de Reuma o Farmacia. Solo se admiten vínculos de los cinco encargos conocidos mediante preconsulta atendida o seguimiento atendido y verificado. Las demás actuaciones independientes se mantienen en Contactos. El JSON por contacto no guarda el índice de vínculos. La recarga vacía la sesión.

El mapa 01 y las dependencias 09 son generados. Regenerar ambos si se combina la rama con otra entrega. La prueba de navegador se ejecuta con node tools/enf_longitudinal_browser_check.mjs con Playwright en PATH. Incluye repetición, cambios de versión, relevo y cierre. Candidato de demostración para revisión, sin autorización de piloto.

PR #1199 en borrador. El primer control de inventario detectó que faltaba registrar la prueba. Se amplió la reserva a tools/ci_checks_navegador.list para ejecutarla en cada revisión.

## Reconciliación y publicación del 28 de diciembre
Sil autorizó reconciliar #1199 con la base cc3eb325 y publicar tras pruebas. WO-ENF-1199-INT en worktree independiente; conservar ramas. Los conflictos en HTML y contacto.js de la base eran solo huellas; se conservan las funcionalidades longitudinales, ambas cabeceras CSS restauradas por #1207 y las listas completas. Regenerar mapas y hashes sobre el árbol combinado. Sin cambios respecto a la base en libros, Reuma ni Farmacia. Se evita el destello al mantener la pantalla anterior hasta que carga la nueva y se preparan las pantallas en segundo plano de una en una. Se conserva el borrador y la cabecera de Educación vinculada. Prueba dirigida de navegación con recursos lentos, cambio de destino, conservación de hora, las siete vistas en tres tamaños, cinco historias y prefijo. Reversión mediante revert del merge. Sin persistencia ni autorización de piloto.
