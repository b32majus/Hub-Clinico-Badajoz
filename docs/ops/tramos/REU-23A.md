# REU-23A · Filtros terapéuticos de medicación vigente R17

[Issue #1248](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/1248) · base `promueve/nexus-v4` `2c08d7316b146e6b52c8d3f23544b2412239d8b8` · rama `feat/reu-23a-filtros-vigentes`. Candidato privado validado por Sil; integración y publicación autorizadas el 31/12/2026 condicionadas a controles. Consultar issue para estado final y SHA de Pages.

## Contrato y alcance

El selector y la cohorte de Estadísticas R17 reutilizan `ReumaEstadisticasMedicacion.evaluarFilas` y la memo del agregado REU-22F por carga y fecha. Familia registrada y principio (o fármaco si falta principio) exacto, sin inferencias; si se combinan ambos filtros deben corresponder al mismo tratamiento. Coexistencia permitida, opciones únicas vigentes, locales incluidos en filtro específico. Sin filtros se mantienen fichas no evaluables; con filtros quedan fuera. Sin fallback de texto en R17. Conservar lógica anterior solo en perfiles no R17. Selección válida se conserva al recargar; si deja de existir vuelve a Todos. Chips con nodos/textContent. No cambia CSV, historia R17, estética, otros servicios ni XLSX; únicamente hashes de consumidores de recursos.

## Evidencia y límites

RED inicial: ocho fichas con selector vacío. GREEN: 49 comprobaciones navegador, 33 motor, 8 CSV, 15 puerto y versionado. QA real privada por Tailscale con libro sintético: ocho opciones, 8→4→0→2→8 fichas, sin errores de página. GLM PASS independiente de contrato, combinación, invalidación de caché y seguridad; tres observaciones menores sin regresión, no requieren cambios. No prueba Office ni piloto real. Cora coordinó/validó; DeepSeek V4.1 Flash implementó los tres módulos; GLM revisó solo diff de producto. No se repite batería local general; CI obligatoria y comprobación de SHA servido antes del cierre.

## Reversión y continuidad

Revert de PR si hay regresión; conservar rama, no restaurar ni migrar Excel. No duplicar esta capacidad en otra tanda. Pendientes de validación profesional y Office continúan en el maestro VPS; no se cierran por esta entrega.
