# REU-18 · Apertura y consulta del libro de Reuma

[Issue #1236](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/1236). Sil autorizó integrar, comprobar y cerrar A–F en una PR conservando la rama. Base promueve/nexus-v4 d1c55e9d3056073e18e94d25eb171ba83afab83d verificada en GitHub, Pages y espejo. Reserva REU-18F, clon aislado feat/reu-18f-privada. Las fichas privadas anteriores documentan etapas del mismo trabajo.

- Objetivo. Abrir 100.000 actos sintéticos completos en menos de 15 segundos en el equipo de prueba. Integrar la lectura en la selección habitual, conservar el profesional y los datos de las cinco hojas y proteger el cambio de libro.
- Alcance. [Sesión compacta](REU-18D.md), [lectura por paciente y cohorte](REU-18E.md), [lector por hojas](REU-18F.md), acceso, pruebas y documentación. No modificar libros, mínimos clínicos, exportación, tratamiento ni servicios externos.
- Controles. Verificar acceso habitual, selección de CIP, historial, sesión y filtros con datos ficticios. Reutilizar conservación ya demostrada. Comprobar versiones, mapa, diff y verificación rápida en limpio. Subir solo la rama revisada. Esperar los controles del SHA de la PR antes de la fusión y comprobar después Pages y sincronización.
- Reversión. PR inversa autorizada desde la base conocida, conservando ramas y libros. Las vistas de revisión permanecen en el VPS. Consultar la issue para los SHA finales y la verificación de despliegue.

## Evidencia del candidato

Con Chromium 151 en el VPS, desde la selección habitual del XLSX hasta poder elegir profesional transcurrieron 7,561 s para 100.000 visitas sintéticas. Tras elegirlo, 1,685 s hasta la sesión. La búsqueda tardó 875 ms, el panel 1,128 s y las estadísticas 3,680 s. El filtro pasó de 33.335 pacientes a 6.667 en AR y recuperó el total. La medición es local y depende del libro y el equipo.

La prueba de conservación por hojas cotejó 6.826.705 valores tras recargar. El control de borradores verificó la cancelación del cambio de paciente sin perder la ficha. Las fórmulas y errores de celda de las pruebas se rechazaron conservando la base previa. Los dos XLSX permanecen intactos.

El diccionario reproducible cubre 1.069 claves y 3.486 posiciones. Quedan por contrastar 67 unidades numéricas y 98 usos específicos. R12 y R29 mantienen el alcance pendiente de validación profesional y Office de escritorio. Esta prueba no certifica el piloto ni cierra #1193 o #1195.
