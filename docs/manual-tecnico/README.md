# Manual técnico de Nexus

Esta guía permite seguir una acción desde la pantalla hasta el dato que se recupera. Está dirigida a quien conoce desarrollo web y empieza a mantener Nexus.

## Por dónde empezar

1. Comprueba la rama, la revisión y el estado del árbol. Lee [arquitectura](00-arquitectura.md) y ubica la pantalla en el [mapa](01-mapa.md).
2. Si investigas un fallo, abre los [recorridos funcionales](11-flujos-funcionales.md). Si vas a cambiar una función, consulta primero [qué páginas cargan el archivo](09-dependencias.md) y [qué comportamientos dependen de ella](10-mantenimiento.md).
3. Reproduce el caso con datos sintéticos. Consulta [comprobaciones](03-comprobaciones.md) para el entorno de desarrollo y [decisiones](07-decisiones.md) cuando falte una definición de producto.
4. Antes de entregar, revisa el capítulo afectado y deja claro qué se ha podido comprobar en la versión examinada.

## Índice

| Capítulo | Qué resuelve |
|---|---|
| [00-arquitectura.md](00-arquitectura.md) | Cómo está pensado Nexus: módulos, el Excel como adaptador, reglas clínicas fijas. |
| [01-mapa.md](01-mapa.md) | Qué es Nexus, sus páginas y el papel de cada carpeta (lista y recuentos generados). |
| [02-publicacion.md](02-publicacion.md) | Cómo llega el sitio a GitHub Pages, versión del sitio y `?v=`. |
| [03-comprobaciones.md](03-comprobaciones.md) | Qué checks hay, cómo se ejecutan y qué no cubre la CI. |
| [04-excel-reuma.md](04-excel-reuma.md) | Cómo se añade una columna al Excel de Reuma, con el caso #1064. |
| [05-fronteras-exportacion.md](05-fronteras-exportacion.md) | Por qué Farmacia y Reuma exportan a través de una frontera. |
| [06-borrador-y-datos-navegador.md](06-borrador-y-datos-navegador.md) | Qué queda en el navegador y qué borra el borrador de Reuma. |
| [07-decisiones.md](07-decisiones.md) | Cómo leer decisiones y preguntas abiertas; invariantes clínicos. |
| [08-modulo-nuevo.md](08-modulo-nuevo.md) | Qué ficheros tocar para añadir un módulo, en qué orden. |
| [09-dependencias.md](09-dependencias.md) | Qué páginas y módulos cargan cada recurso. Se regenera con la versión. |
| [10-mantenimiento.md](10-mantenimiento.md) | Qué revisar al modificar una regla, su persistencia o sus salidas. |
| [11-flujos-funcionales.md](11-flujos-funcionales.md) | Cómo seguir una solicitud, visita, aviso o resultado desde el origen hasta la relectura. |

## Autoridad

Este manual describe el repositorio; no manda sobre él. La autoridad vigente
está en `AGENTS.md`, `CODING_STANDARDS.md`, `docs/INDEX.md`,
`docs/ops/WORK_ORDER_STATUS.md` y el issue o contrato aceptado de cada tarea.
`docs/DECISIONES.md` es un índice: la fuente que cita manda.
`docs/MAPA.md` cataloga los documentos y avisa de cuáles son históricos.

## Alcance de esta edición

R17 y R22 documentan el candidato local del 27 de diciembre de 2026. Consulta el [estado de trabajo](../ops/WORK_ORDER_STATUS.md) para separar cambios locales y publicados. Los capítulos 01 y 09 incluyen información generada. Los capítulos 10 y 11 necesitan revisión humana cuando cambia una relación funcional. Los ejemplos no acreditan el funcionamiento de los paquetes hospitalarios.

## Pendiente

- **Servidor del hospital.** Es el objetivo de ADR-009, todavía no autorizado.
  Este manual solo cubre la publicación actual en Pages.
- **Validación clínica y piloto.** Fuera de alcance. Que un check pase no
  acredita uso asistencial.
