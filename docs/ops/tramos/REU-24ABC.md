# REU-24ABC · Informe para paciente, relectura PASI/BSA y cierre de fase técnica

Base `d39b5cdde5d6126146d3ebade7eca8a9aa05f207` · integración `integracion/reu-24abc-311226` · Sil aceptó el informe, la relectura PASI/BSA y los últimos ajustes y autorizó integrar y publicar el 31/12/2026. La issue y la PR con el marcador REU-24ABC acreditan integración, CI y despliegue.

## Alcance
- **A, informe para paciente (#1049/C06, maqueta R02):** informe asistencial profesional desde las dos visitas, con revisión humana obligatoria antes de imprimir o guardar PDF. No incluye instrucciones de prescripción sin decisión expresa del acto. El aviso de tratamiento vigente sin decisión usa los datos estructurados de R17, no los rótulos de pantalla. No escribe en Excel ni guarda nada.
- **A, analítica histórica:** al revisar una visita anterior, en todas las patologías, desaparecen el desplegable «Valor exacto»/cotas y la casilla de límite; la cifra del acto se ve en su campo (el cero se ve cero, el vacío queda vacío). La captura de visitas nuevas no cambia.
- **A, metrología en APs:** plegada de inicio, con la nota «Solo si presenta clínica axial». EspA sigue abierta.
- **B, relectura PASI/BSA:** la consulta de una primera visita APs cerrada muestra PASI y BSA registrados.
- **Prueba antigua:** se actualiza una sola expectativa literal del recorrido de analítica al texto ya publicado («Resultado de la última visita positivo»).
- **Contrato Excel:** R17 es la primera versión oficial; no hay compatibilidad con libros XLSX anteriores. Ningún XLSX cambia.

## Fuera de alcance y pendientes (C)
La fase de desarrollo activo de Reuma queda cerrada tras la publicación. No es autorización de piloto. Siguen abiertos, condicionados a profesionales, centros o producto:

| Asunto | Estado técnico | Pendiente |
|---|---|---|
| #1049 / C06 | Alcance R02 aceptado | Contenido por patología, texto y firma del centro, lenguaje sencillo; validación profesional |
| #1042 / R08 | Publicado en parte | Validación profesional y de centro de plazos y redacción |
| #1048 / R09 | Publicada la v1 | Formatos, unidades y analitos por centro |
| #1052 | BASFI, LES y Sjögren publicados en parte | Revisión clínica |
| #1046 | Publicado en parte | Vistas guardadas, filtro PROM por valor, semántica de fuentes |
| #1160 | Partes de Reuma publicadas | Se cierra por servicio; la parte de Farmacia no se adjudica aquí |
| #1065 / #1066 | Sin implementar | Catálogo de lesiones y decisión de producto |
| R16 | Contención publicada | Criterio clínico |
| Office | No ejecutado | Prueba en Excel de escritorio por centro |
| F05, F08, C01, F16, F17 | Parcial | Acuerdos entre servicios |

## Evidencia
A: 36/36 del informe, 8/8 del aviso de vigente, 31/31 de analítica y metrología (tramo privado, no repetidas). B: 8/8. Sobre el candidato integrado: `reuma_analitica_browser_check.mjs` PASS (diez recorridos, con la línea importada) y `reuma_pasi_bsa_consulta_browser_check.mjs` 8/8. Versiones (22 entradas, 222 recursos), mapa, listas CI, `git diff --check` y 19 XLSX sin cambios. DeepSeek V4.1 Flash implementó A y B; GLM 5.3 Flash revisó A una ronda; Sonnet 5.6 lideró e integró.

## Límites
Sin probar: camino de medicación ilegible del aviso, dos tratamientos vigentes a la vez, EspA y Sjögren en el informe, cotas y estados de analítica con datos de libro, Office e impresora real. Solo datos sintéticos.

## Ramas y reversión
Se conservan `feat/reu-24a-informe-paciente` (734aa934d5e9c207121fe1e6c9f8fb20824984a2) y `feat/reu-24b-relectura-pasi-bsa` (7bf17d834bafdc4c2ac48a89b16a92621e797d06), locales. Revertir lo publicado exige un nuevo GO y una PR inversa; sin reescribir historia ni migrar datos.
