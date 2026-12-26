# Orden de Columnas Excel Reuma v2

> Fecha: 2026-05-04. Contrato de orden exacto para las columnas v2 finales con AUDIT-FIX-2: DAPSA incorporado a APs.

## 1. Regla general

Todas las hojas clinicas (`AR`, `ESPA`, `APS`, `LES`, `SJOGREN`) deben compartir el mismo orden de cabeceras para que el flujo sea siempre:

```text
rellenar Hub -> exportar fila -> pegar una sola vez en la hoja de patologia
```

El orden final es:

1. Columnas `1-321`: bloque historico canonico del Excel maestro original.
2. Columnas `322-365`: contexto v2 comun + prebiologico/vacunacion.
3. Columnas `366-438`: LES, incluyendo trazabilidad de SLEDAI-2K y SLICC/ACR SDI.
4. Columnas `439-491`: Sjogren, incluyendo trazabilidad de ESSDAI.
5. Columnas `492-497`: APs/DAPSA explicito. En hojas no APs exporta `NA`.
6. Columnas `498-533`: pauta de las lineas de tratamiento del plan actual y del cambio (#919, 12-11-2026). Vacio = no consta, en todas las patologias.
7. Columna `534`: `MDA_Criterios_Cumplidos`, recuento de criterios MDA cumplidos (#942, 14-11-2026). En hojas no APs exporta `NA`.
8. Columnas `535-579`: datos de los formularios que no llegaban al Excel (#1062 tramo 2c, 04-12-2026). Seccion 3.7.
9. Columna `580`: `Codigo_CIE10`, codigo CIE-10-ES del diagnostico principal (#1034, 05-12-2026). Seccion 3.8.
10. Columnas `581-592`: `Fecha_Nacimiento`, `BASFI_P1`..`BASFI_P10`, `BASFI_Result` (#1074 y #1075, 05-12-2026). Seccion 3.9.
11. Columnas `593-594`: `Colesterol_Total` y `Trigliceridos` (#1064, 05-12-2026). Seccion 3.10.
12. Columnas `595-618`: `<Grupo>_Via_1..3` de los seis grupos del plan y del cambio y la induccion de los biologicos (#1069, 06-12-2026). Seccion 3.11.
13. Columna `619`: `Codigo_Consulta`, codigo de la consulta monografica del centro (#1063, 07-12-2026). Seccion 3.12.
14. Columnas `620-646`: via, pauta y «otra pauta» de los tratamientos previos (#1146, 12-12-2026). Seccion 3.13.

Total final vigente: `646` columnas por hoja clinica.

## 2. Columnas 1-321: bloque historico

Las columnas `1-321` se copian exactamente desde `Hub_Clinico_Maestro.xlsx`, hoja `AR`, y deben coincidir byte a byte con AR/ESPA/APS historicas.

- Primera columna: `ID_Paciente`.
- Ultima columna historica: `CASPAR_Resultado`.
- No renombrar.
- No reordenar.
- No insertar columnas nuevas en medio.
- No eliminar columnas.

## 3. Columnas v2 finales exactas

### 3.1 Contexto comun y prebiologico/vacunacion

| Posicion | Columna |
|---:|---|
| 322 | `Fecha_Diagnostico` |
| 323 | `Estado_Prebiologico_Final` |
| 324 | `Fecha_Validacion_Prebiologico` |
| 325 | `Profesional_Validador` |
| 326 | `Decision_Clinica_Manual` |
| 327 | `Hemograma_Solicitado` |
| 328 | `Hemograma_Fecha_Solicitud` |
| 329 | `Hemograma_Recibido` |
| 330 | `Hemograma_Fecha_Recepcion` |
| 331 | `Hemograma_Correcto` |
| 332 | `Hemograma_Observaciones` |
| 333 | `Bioquimica_Solicitada` |
| 334 | `Bioquimica_Fecha_Solicitud` |
| 335 | `Bioquimica_Recibida` |
| 336 | `Bioquimica_Fecha_Recepcion` |
| 337 | `Bioquimica_Correcta` |
| 338 | `Bioquimica_Observaciones` |
| 339 | `Serologias_Solicitadas` |
| 340 | `Serologias_Fecha_Solicitud` |
| 341 | `Serologias_Recibidas` |
| 342 | `Serologias_Fecha_Recepcion` |
| 343 | `Serologias_Correctas` |
| 344 | `Serologias_Observaciones` |
| 345 | `IGRA_Mantoux_Solicitado` |
| 346 | `IGRA_Mantoux_Tipo` |
| 347 | `IGRA_Mantoux_Fecha_Solicitud` |
| 348 | `IGRA_Mantoux_Recibido` |
| 349 | `IGRA_Mantoux_Fecha_Recepcion` |
| 350 | `IGRA_Mantoux_Resultado` |
| 351 | `IGRA_Mantoux_Observaciones` |
| 352 | `Rx_Torax_Solicitada` |
| 353 | `Rx_Torax_Fecha_Solicitud` |
| 354 | `Rx_Torax_Recibida` |
| 355 | `Rx_Torax_Fecha_Recepcion` |
| 356 | `Rx_Torax_Correcta` |
| 357 | `Rx_Torax_Observaciones` |
| 358 | `Vacunacion_Revisada` |
| 359 | `Vacunacion_OK` |
| 360 | `Medicina_Preventiva_Requiere_Derivacion` |
| 361 | `Medicina_Preventiva_Derivada` |
| 362 | `Medicina_Preventiva_Fecha_Derivacion` |
| 363 | `Vacunas_Pendientes` |
| 364 | `Vacunacion_Observaciones` |
| 365 | `Observaciones_Prebiologico` |

### 3.2 LES

| Posicion | Columna |
|---:|---|
| 366 | `SLEDAI` |
| 367 | `SLEDAI_2K` |
| 368 | `SLICC_SDI` |
| 369 | `Dosis_Prednisona` |
| 370 | `Brote_Actual` |
| 371 | `Tipo_Brote` |
| 372 | `Actividad_Global_Medico` |
| 373 | `Actividad_Global_Paciente` |
| 374 | `LES_Cutaneo` |
| 375 | `LES_Articular` |
| 376 | `LES_Renal` |
| 377 | `LES_Neurologico` |
| 378 | `LES_Hematologico` |
| 379 | `LES_Seroso` |
| 380 | `LES_Cardiopulmonar` |
| 381 | `LES_Vascular` |
| 382 | `LES_Ocular` |
| 383 | `LES_Otros` |
| 384 | `LES_Manifestaciones_Descripcion` |
| 385 | `ANA_LES` |
| 386 | `Anti_DNA` |
| 387 | `Anti_Sm` |
| 388 | `Anti_Ro` |
| 389 | `Anti_La` |
| 390 | `C3` |
| 391 | `C4` |
| 392 | `Proteinuria_LES` |
| 393 | `Sedimento_Urinario_LES` |
| 394 | `Creatinina_LES` |
| 395 | `PCR_LES` |
| 396 | `VSG_LES` |
| 397 | `Hemograma_Alteraciones_LES` |
| 398 | `Otros_Hallazgos_Analitica_LES` |
| 399 | `EVA_Dolor_LES` |
| 400 | `EVA_Fatiga_LES` |
| 401 | `EVA_Global_LES` |
| 402 | `Calidad_Vida_Comentario_LES` |
| 403 | `sledaiSeizure` |
| 404 | `sledaiPsychosis` |
| 405 | `sledaiOrganicBrainSyndrome` |
| 406 | `sledaiVisualDisturbance` |
| 407 | `sledaiCranialNerveDisorder` |
| 408 | `sledaiLupusHeadache` |
| 409 | `sledaiCVA` |
| 410 | `sledaiVasculitis` |
| 411 | `sledaiArthritis` |
| 412 | `sledaiMyositis` |
| 413 | `sledaiUrinaryCasts` |
| 414 | `sledaiHematuria` |
| 415 | `sledaiProteinuria` |
| 416 | `sledaiPyuria` |
| 417 | `sledaiRash` |
| 418 | `sledaiAlopecia` |
| 419 | `sledaiMucosalUlcers` |
| 420 | `sledaiPleurisy` |
| 421 | `sledaiPericarditis` |
| 422 | `sledaiLowComplement` |
| 423 | `sledaiIncreasedDNABinding` |
| 424 | `sledaiFever` |
| 425 | `sledaiThrombocytopenia` |
| 426 | `sledaiLeukopenia` |
| 427 | `sliccOcular` |
| 428 | `sliccNeuropsychiatric` |
| 429 | `sliccRenal` |
| 430 | `sliccPulmonary` |
| 431 | `sliccCardiovascular` |
| 432 | `sliccPeripheralVascular` |
| 433 | `sliccGastrointestinal` |
| 434 | `sliccMusculoskeletal` |
| 435 | `sliccSkin` |
| 436 | `sliccEndocrineDiabetes` |
| 437 | `sliccGonadal` |
| 438 | `sliccMalignancy` |

### 3.3 Sjogren

| Posicion | Columna |
|---:|---|
| 439 | `ESSPRI_Sequedad` |
| 440 | `ESSPRI_Fatiga` |
| 441 | `ESSPRI_Dolor` |
| 442 | `ESSPRI_Result` |
| 443 | `ESSDAI_Result` |
| 444 | `EVA_Sequedad_Oral` |
| 445 | `EVA_Sequedad_Ocular` |
| 446 | `EVA_Fatiga_Sjogren` |
| 447 | `EVA_Dolor_Sjogren` |
| 448 | `EVA_Global_Sjogren` |
| 449 | `Sjogren_Ocular_Man` |
| 450 | `Sjogren_Oral_Man` |
| 451 | `Sjogren_Glandular` |
| 452 | `Sjogren_Articular_Man` |
| 453 | `Sjogren_Cutaneo` |
| 454 | `Sjogren_Pulmonar` |
| 455 | `Sjogren_Renal` |
| 456 | `Sjogren_Neurologico` |
| 457 | `Sjogren_Hematologico` |
| 458 | `Sjogren_Linfoma_Riesgo` |
| 459 | `Sjogren_Manifestaciones_Descripcion` |
| 460 | `ANA_Sjogren` |
| 461 | `FR_Sjogren` |
| 462 | `Anti_Ro_Sjogren` |
| 463 | `Anti_La_Sjogren` |
| 464 | `C3_Sjogren` |
| 465 | `C4_Sjogren` |
| 466 | `Crioglobulinas` |
| 467 | `Proteinograma` |
| 468 | `Biopsia_Glandula_Salival` |
| 469 | `Test_Schirmer` |
| 470 | `Tincion_Ocular` |
| 471 | `Flujo_Salival` |
| 472 | `Ecografia_Glandular` |
| 473 | `PCR_Sjogren` |
| 474 | `VSG_Sjogren` |
| 475 | `Otros_Hallazgos_Analitica_Sjogren` |
| 476 | `Trat_Sintomatico_Sequedad` |
| 477 | `Trat_Sintomatico_Sequedad_Dosis` |
| 478 | `Trat_Inmunomodulador` |
| 479 | `Trat_Inmunomodulador_Dosis` |
| 480 | `essdaiConstitutional` |
| 481 | `essdaiLymphadenopathy` |
| 482 | `essdaiGlandular` |
| 483 | `essdaiArticular` |
| 484 | `essdaiCutaneous` |
| 485 | `essdaiPulmonary` |
| 486 | `essdaiRenal` |
| 487 | `essdaiMuscular` |
| 488 | `essdaiPeripheralNervousSystem` |
| 489 | `essdaiCentralNervousSystem` |
| 490 | `essdaiHematological` |
| 491 | `essdaiBiological` |

### 3.4 APs/DAPSA

| Posicion | Columna |
|---:|---|
| 492 | `DAPSA_Result` |
| 493 | `DAPSA_NAD68` |
| 494 | `DAPSA_NAT66` |
| 495 | `DAPSA_EVA_Dolor_Paciente` |
| 496 | `DAPSA_EVA_Global_Paciente` |
| 497 | `DAPSA_PCR` |

### 3.5 Pauta de las lineas de tratamiento (#919)

Una pareja por hueco (1-3) y grupo: `..._Pauta_N` lleva el codigo del catalogo comun de pautas de Farmacia (`scripts/farmacia_pautas_catalog.js`, p. ej. `SEMANAL`, `CADA_2_SEMANAS`, `OTRO`); `..._Pauta_Otro_N` lleva el texto libre solo cuando la pauta es `OTRO`. Los huecos son los mismos que las columnas de farmaco y dosis (`Trat_*`, `Cambio_*`). Sin unidad de dosis. La via no va aqui: desde #1069 tiene su propio bloque al final (595-612), se propone desde la presentacion (solo si la AEMPS da una unica via) y se puede editar; no se deduce del farmaco. Vacio = no consta.

| Posicion | Columna |
|---:|---|
| 498 | `Trat_Sistemico_Pauta_1` |
| 499 | `Trat_Sistemico_Pauta_Otro_1` |
| 500 | `Trat_Sistemico_Pauta_2` |
| 501 | `Trat_Sistemico_Pauta_Otro_2` |
| 502 | `Trat_Sistemico_Pauta_3` |
| 503 | `Trat_Sistemico_Pauta_Otro_3` |
| 504 | `Trat_FAME_Pauta_1` |
| 505 | `Trat_FAME_Pauta_Otro_1` |
| 506 | `Trat_FAME_Pauta_2` |
| 507 | `Trat_FAME_Pauta_Otro_2` |
| 508 | `Trat_FAME_Pauta_3` |
| 509 | `Trat_FAME_Pauta_Otro_3` |
| 510 | `Trat_Biologico_Pauta_1` |
| 511 | `Trat_Biologico_Pauta_Otro_1` |
| 512 | `Trat_Biologico_Pauta_2` |
| 513 | `Trat_Biologico_Pauta_Otro_2` |
| 514 | `Trat_Biologico_Pauta_3` |
| 515 | `Trat_Biologico_Pauta_Otro_3` |
| 516 | `Cambio_Sistemico_Pauta_1` |
| 517 | `Cambio_Sistemico_Pauta_Otro_1` |
| 518 | `Cambio_Sistemico_Pauta_2` |
| 519 | `Cambio_Sistemico_Pauta_Otro_2` |
| 520 | `Cambio_Sistemico_Pauta_3` |
| 521 | `Cambio_Sistemico_Pauta_Otro_3` |
| 522 | `Cambio_FAME_Pauta_1` |
| 523 | `Cambio_FAME_Pauta_Otro_1` |
| 524 | `Cambio_FAME_Pauta_2` |
| 525 | `Cambio_FAME_Pauta_Otro_2` |
| 526 | `Cambio_FAME_Pauta_3` |
| 527 | `Cambio_FAME_Pauta_Otro_3` |
| 528 | `Cambio_Biologico_Pauta_1` |
| 529 | `Cambio_Biologico_Pauta_Otro_1` |
| 530 | `Cambio_Biologico_Pauta_2` |
| 531 | `Cambio_Biologico_Pauta_Otro_2` |
| 532 | `Cambio_Biologico_Pauta_3` |
| 533 | `Cambio_Biologico_Pauta_Otro_3` |

### 3.6 Recuento de criterios MDA (#942)

| Posicion | Columna |
|---:|---|
| 534 | `MDA_Criterios_Cumplidos` |

- APs (primera visita y seguimiento): numero entero `0-7` de criterios MDA cumplidos, el mismo recuento «x / 7» de la pantalla, solo cuando el veredicto es definitivo (alcanzado o no alcanzado). Vacio si el MDA esta pendiente o no se calculo; nunca se inventa un recuento.
- Otras patologias: `NA`.
- No se exporta el estado de cada criterio: se reconstruye con los 7 valores de las columnas 186-192 y los umbrales del MDA.
- Columna 193 `MDA_Cumple` (#942): `SI` alcanzado, `NO` no alcanzado, vacio si pendiente, sin calcular o la patologia no es APs (antes salia `NO` en esos casos). La primera visita de APs exporta tambien 186-193 (dato basal). 186-192 llevan los valores que consten cuando el veredicto es definitivo, aunque falte alguna fuente; vacias si esta pendiente o no es APs (#1160).

### 3.7 Captura de formularios (#1062 tramo 2c)

| Posicion | Columna |
|---:|---|
| 535 | `ASAS_Criterio_Inicio_Antes_40` |
| 536 | `ASAS_Criterio_Comienzo_Insidioso` |
| 537 | `ASAS_Criterio_Mejoria_Ejercicio` |
| 538 | `ASAS_Criterio_No_Mejoria_Reposo` |
| 539 | `ASAS_Criterio_Dolor_Nocturno` |
| 540 | `CASPAR_Psoriasis_Actual` |
| 541 | `CASPAR_Historia_Personal_Psoriasis` |
| 542 | `CASPAR_Historia_Familiar_Psoriasis` |
| 543 | `CASPAR_Dactilitis` |
| 544 | `CASPAR_Distrofia_Ungueal` |
| 545 | `CASPAR_FR_Negativo` |
| 546 | `CASPAR_Formacion_Osea_Yuxtaarticular` |
| 547 | `HAQ_Ayuda_Vestirse` |
| 548 | `HAQ_Ayuda_Levantarse` |
| 549 | `HAQ_Ayuda_Comer` |
| 550 | `HAQ_Ayuda_Caminar` |
| 551 | `HAQ_Ayuda_Higiene` |
| 552 | `HAQ_Ayuda_Alcanzar` |
| 553 | `HAQ_Ayuda_Prension` |
| 554 | `HAQ_Ayuda_Actividades` |
| 555 | `Psoriasis_Topico_1` |
| 556 | `Psoriasis_Topico_Dosis_1` |
| 557 | `Psoriasis_Topico_2` |
| 558 | `Psoriasis_Topico_Dosis_2` |
| 559 | `Psoriasis_Topico_3` |
| 560 | `Psoriasis_Topico_Dosis_3` |
| 561 | `Psoriasis_Fototerapia_1` |
| 562 | `Psoriasis_Fototerapia_Dosis_1` |
| 563 | `Psoriasis_Fototerapia_2` |
| 564 | `Psoriasis_Fototerapia_Dosis_2` |
| 565 | `Psoriasis_Fototerapia_3` |
| 566 | `Psoriasis_Fototerapia_Dosis_3` |
| 567 | `PCR_Unidad` |
| 568 | `Flexion_Cervical` |
| 569 | `Apofisalgia` |
| 570 | `Hallazgos_Piel_Ojos` |
| 571 | `Otras_Exploraciones` |
| 572 | `Dolor_Periferico_Descripcion` |
| 573 | `DAPSA_Categoria` |
| 574 | `Estado_Prebiologico_Analitica` |
| 575 | `Estado_Prebiologico_Medicina_Preventiva` |
| 576 | `Comorbilidad_Hidradenitis` |
| 577 | `Comorbilidad_Esteatosis` |
| 578 | `Sin_Cambios_Manifestaciones` |
| 579 | `Sin_Cambios_Comorbilidades` |

- Ausente = vacio: nunca `NO`, `ND` ni `0` inventados.
- 535-546 (criterios ASAS y CASPAR uno a uno): `SI` marcado, vacio sin marcar; `NA` en hojas que no son EspA ni APs.
- 547-554 (ayudas HAQ por categoria 1-8): `SI` o vacio.
- 555-566: psoriasis topica y fototerapia, 3 huecos farmaco + dosis, como `Psoriasis_Sistemico_*`.
- 576-577 (`Comorbilidad_Hidradenitis`, `Comorbilidad_Esteatosis`): misma regla que las demas comorbilidades (115-122): `SI` marcada; `NO` si el bloque se respondio (otra marcada o «Ninguna»); vacio si no se respondio.
- `DAPSA_Categoria`: vacio si la pantalla dice «Incompleto»; `NA` si la patologia no es APs (#1160).
- `PCR_Unidad`: `mg/L` o `mg/dL`. Quien lea `PCR` debe leer tambien esta columna; vacia = la PCR no se clasifica ni se promedia (#1160).
- `CDAI_Result` y `SDAI_Result`: solo el numero desde #1160; las filas anteriores llevan «16.0 - Actividad Moderada (10-22)» y el lector las admite.
- 578-579 («Sin cambios» de Seguimiento): `SI` o vacio.
- Columna 366 (SLEDAI antiguo): sale siempre vacia (decision de Sil, 04-12-2026); el SLEDAI real va en `SLEDAI_2K`.

## 4. Aliases de implementacion

Estos aliases no son cabeceras nuevas; sirven para mapear formulario/codigo a cabecera estable:

| Cabecera estable | Alias de formulario/codigo |
|---|---|
| `SLEDAI` | `sledaiResult` |
| `SLEDAI_2K` | `sledai2kResult`, `SLEDAI_2K_Result` |
| `SLICC_SDI` | `sliccAcrSdi`, `SLICC_ACR_SDI` |
| `Dosis_Prednisona` | `dosisPrednisona`, `Dosis_Prednisona_Mg_Dia` |
| `ESSDAI_Result` | `essdaiResult` |
| `ESSPRI_Result` | `esspriResult` |
| `ESSPRI_Sequedad` | `esspriSequedad` |
| `ESSPRI_Fatiga` | `esspriFatiga` |
| `ESSPRI_Dolor` | `esspriDolor` |
| `DAPSA_Result` | `dapsaResult`, `DAPSA`, `dapsa` |
| `DAPSA_NAD68` | `dapsaNAD68` |
| `DAPSA_NAT66` | `dapsaNAT66` |
| `DAPSA_EVA_Dolor_Paciente` | `dapsaEvaDolorPaciente` |
| `DAPSA_EVA_Global_Paciente` | `dapsaEvaGlobalPaciente` |
| `DAPSA_PCR` | `dapsaPCR` |

## 5. Campos descartados como columnas

No crear columnas ni hojas para informes derivados:

- `Solicitud_FH`
- `Solicitud_FH_Texto`
- `Informe_FH`
- `Resumen_FH`
- `Resumen_Farmacia`
- `Bloque_Farmacia`
- `Texto_Farmacia`
- `Solicitud_FH_Log`

Solicitud FH se genera desde datos fuente persistidos en la ultima visita clinica.

## 6. Implicacion para la implementacion

El siguiente cambio funcional debe hacer que `exportManager.js` genere exactamente `533` valores por fila clinica, en este orden:

- Posiciones `1-321`: sin cambios.
- Posiciones `322-365`: nuevo bloque comun/prebiologico.
- Posiciones `366-438`: LES, `NA` si no aplica.
- Posiciones `439-491`: Sjogren, `NA` si no aplica.
- Posiciones `492-497`: APs/DAPSA, `NA` si no aplica.
- Posiciones `498-533`: pauta del plan y del cambio, vacio si no consta.

La demo v2 no debe generarse hasta que formulario/export/dashboard/FH esten alineados con este orden.

## AUDIT-FIX-2 ejecutado — DAPSA incorporado al contrato APs

- Motivo: APs v2 necesitaba DAPSA como métrica clínica principal y no estaba persistida en el contrato Excel.
- El contrato pasa de `491` a `497` columnas por hoja clínica.
- Columnas añadidas: `DAPSA_Result`, `DAPSA_NAD68`, `DAPSA_NAT66`, `DAPSA_EVA_Dolor_Paciente`, `DAPSA_EVA_Global_Paciente`, `DAPSA_PCR`.
- Impacto: formulario APs, `formController`, `exportManager`, demo, `dataManager`, dashboard, estadísticas, eventos terapéuticos y Solicitud FH quedan alineados con DAPSA.
- Criterio de unidad: `DAPSA_PCR` se guarda como PCR mg/L; la calculadora convierte a mg/dL dividiendo entre 10 para el total DAPSA.

## AUDIT-FIX-2B ejecutado — Estandarización de PCR (mg/L)

- Unidad canónica del Hub para PCR en UI/Excel/export/import: `mg/L`.
- `DAPSA_PCR` se mantiene como cabecera estable del contrato y almacena PCR en `mg/L`.
- Conversión por fórmula:
  - `DAPSA`: convierte PCR `mg/L -> mg/dL` dividiendo entre `10`.
  - `SDAI`: convierte PCR `mg/L -> mg/dL` dividiendo entre `10`.
  - `DAS28-CRP`: usa PCR en `mg/L` sin conversión.
  - `ASDAS-CRP`: usa PCR en `mg/L` sin conversión.
  - `CDAI`: no usa PCR.
- Restricción de seguridad clínica:
  - No usar `mg/mL`.
  - No inferir unidad por magnitud del valor.
  - No usar heurísticas tipo `if (pcr > 10) pcr = pcr / 10`.

## #919 — pauta en las lineas de tratamiento (12-11-2026)

- Decision de Sil: la linea de tratamiento es igual en Reuma y Farmacia: farmaco (presentacion AEMPS) + dosis (texto libre) + pauta del catalogo comun. Sin unidad ni via.
- El contrato pasa de `497` a `533` columnas por hoja clinica; las 36 nuevas van al final (seccion 3.5).
- Alcance: plan actual (primera visita) y cambio de tratamiento (seguimiento). Previos, psoriasis y Sjogren sin cambios.
- La demo `data/Hub_Clinico_Maestro_V2_DEMO.xlsx` incorpora las 36 cabeceras.
- Las funciones `generateLegacyRow497`, `projectVisitAct497` y `exportarAct497` conservan su nombre; la longitud la fija `FINAL_V2_EXPORT_COLUMN_COUNT`.

## #942 — MDA preparado para explotacion de datos (14-11-2026)

- Decision de Sil: el export debe servir para investigacion. El contrato pasa de `533` a `534` columnas por hoja clinica; la nueva `MDA_Criterios_Cumplidos` va al final (seccion 3.6).
- `MDA_Cumple` (193) deja de exportar `NO` cuando el MDA esta pendiente o no aplica (ausente ≠ NO).
- La primera visita de APs exporta el bloque MDA (186-193 y 534) como dato basal.

### 3.8 Codigo CIE-10 del diagnostico (#1034)

| Posicion | Columna |
|---:|---|
| 580 | `Codigo_CIE10` |

- Un codigo fijo por diagnostico (tabla unica `scripts/farmacia_codigos_patologia.js`): AR `M06.9`, APs `L40.50`, EspA `M45.9` (pendiente de confirmar por la unidad de codificacion), LES `M32.9`, Sjogren `M35.00`.
- Sin diagnostico o diagnostico fuera de la tabla = vacio; nunca se infiere.

### 3.9 Fecha de nacimiento y BASFI (#1074, #1075)

| Posicion | Columna |
|---:|---|
| 581 | `Fecha_Nacimiento` |
| 582-591 | `BASFI_P1` .. `BASFI_P10` |
| 592 | `BASFI_Result` |

- `Fecha_Nacimiento`: la fecha tal como sale del campo de fecha (`AAAA-MM-DD`), el mismo formato que `Fecha_Visita`. Vacia si no se rellena. El lector la usa para calcular la edad (filtro de Estadisticas y panel del paciente).
- BASFI (version espanola validada, Ariza-Ariza et al., Rev Esp Reumatol 2004;31(6):372-8): 10 items de 0 (facil) a 10 (imposible); `BASFI_Result` es la media aritmetica de los 10 con 1 decimal, solo si estan los 10 contestados (si falta alguno, vacio; nunca se imputa). Solo se rellena en EspA; en las demas hojas salen vacias.

### 3.10 Colesterol total y trigliceridos (#1064)

| Posicion | Columna |
|---:|---|
| 593 | `Colesterol_Total` |
| 594 | `Trigliceridos` |

- Decision de Sil (05-12-2026): colesterol total y trigliceridos de la analitica sanguinea, en `mg/dL`, sin selector de unidad (el analisis siempre los informa en `mg/dL`).
- En Primera visita y Seguimiento, en las 5 patologias. El valor se exporta tal cual lo escribe el formulario; vacio si no se rellena. Ausente = vacio, nunca 0: no se calcula nada a partir de ellos (ni riesgo cardiovascular ni categorias).

### 3.11 Via e induccion de las lineas de tratamiento (#1069)

La via de cada linea del plan y del cambio va en su propio bloque, con los mismos grupos y huecos que la pauta de la seccion 3.5; detras van las tres de induccion de los biologicos del plan y las tres del cambio. Vacio = no consta: ni la via ni la induccion se deducen del farmaco ni de la dosis.

| Posicion | Columna |
|---:|---|
| 595 | `Trat_Sistemico_Via_1` |
| 596 | `Trat_Sistemico_Via_2` |
| 597 | `Trat_Sistemico_Via_3` |
| 598 | `Trat_FAME_Via_1` |
| 599 | `Trat_FAME_Via_2` |
| 600 | `Trat_FAME_Via_3` |
| 601 | `Trat_Biologico_Via_1` |
| 602 | `Trat_Biologico_Via_2` |
| 603 | `Trat_Biologico_Via_3` |
| 604 | `Cambio_Sistemico_Via_1` |
| 605 | `Cambio_Sistemico_Via_2` |
| 606 | `Cambio_Sistemico_Via_3` |
| 607 | `Cambio_FAME_Via_1` |
| 608 | `Cambio_FAME_Via_2` |
| 609 | `Cambio_FAME_Via_3` |
| 610 | `Cambio_Biologico_Via_1` |
| 611 | `Cambio_Biologico_Via_2` |
| 612 | `Cambio_Biologico_Via_3` |
| 613 | `Trat_Biologico_Induccion_1` |
| 614 | `Trat_Biologico_Induccion_2` |
| 615 | `Trat_Biologico_Induccion_3` |
| 616 | `Cambio_Biologico_Induccion_1` |
| 617 | `Cambio_Biologico_Induccion_2` |
| 618 | `Cambio_Biologico_Induccion_3` |

- 595-612 (via): `SC`, `IV`, `Oral`, `IM` u `Otra`, la elegida en la linea y editable. Al elegir la presentacion se propone la via solo si la AEMPS da una unica (`NexusBuscadorFarmacos.viaParaSelect`); sin via o con varias queda vacia. Vacio = no consta.
- 613-618 (induccion): `SI`, `NO` o vacio, solo en los biologicos del plan y del cambio. Vacio = no consta y NUNCA se interpreta como `NO`; se consigna a mano, no se propone.
- La pauta y la induccion nunca se proponen desde la presentacion; los tratamientos de psoriasis no llevan via ni induccion y no cambian. Desde #1146 los tratamientos previos llevan via y pauta (seccion 3.13), nunca induccion.
- El Excel pasa de 594 a 618 columnas; las 24 van al final.

### 3.12 Codigo de la consulta monografica (#1063)

| Posicion | Columna |
|---:|---|
| 619 | `Codigo_Consulta` |

- Lo da la casilla «Consulta monografica (<codigo>)» bajo el diagnostico primario (Primera visita y Seguimiento). Solo aparece si el centro tiene codigo en `modules/centroConfig.js` (Candelaria: `X-REU-SPA`; Extremadura: ninguno, la casilla no aparece) y el diagnostico es EspA o APs.
- Se marca sola al entrar en EspA/APs y el profesional puede desmarcarla (consulta general).
- EspA/APs: el codigo si esta marcada; vacio si no (o sin codigo de centro). Nunca `NO`. AR, LES y Sjogren: `NA`.
- No sale en la nota TXT. El Excel pasa de 618 a 619 columnas.

### 3.13 Via y pauta de los tratamientos previos (#1146)

| Posicion | Columna |
|---:|---|
| 620 | `Previo_Sistemico_Via_1` |
| 621 | `Previo_Sistemico_Pauta_1` |
| 622 | `Previo_Sistemico_Pauta_Otro_1` |
| 623 | `Previo_Sistemico_Via_2` |
| 624 | `Previo_Sistemico_Pauta_2` |
| 625 | `Previo_Sistemico_Pauta_Otro_2` |
| 626 | `Previo_Sistemico_Via_3` |
| 627 | `Previo_Sistemico_Pauta_3` |
| 628 | `Previo_Sistemico_Pauta_Otro_3` |
| 629 | `Previo_FAME_Via_1` |
| 630 | `Previo_FAME_Pauta_1` |
| 631 | `Previo_FAME_Pauta_Otro_1` |
| 632 | `Previo_FAME_Via_2` |
| 633 | `Previo_FAME_Pauta_2` |
| 634 | `Previo_FAME_Pauta_Otro_2` |
| 635 | `Previo_FAME_Via_3` |
| 636 | `Previo_FAME_Pauta_3` |
| 637 | `Previo_FAME_Pauta_Otro_3` |
| 638 | `Previo_Biologico_Via_1` |
| 639 | `Previo_Biologico_Pauta_1` |
| 640 | `Previo_Biologico_Pauta_Otro_1` |
| 641 | `Previo_Biologico_Via_2` |
| 642 | `Previo_Biologico_Pauta_2` |
| 643 | `Previo_Biologico_Pauta_Otro_2` |
| 644 | `Previo_Biologico_Via_3` |
| 645 | `Previo_Biologico_Pauta_3` |
| 646 | `Previo_Biologico_Pauta_Otro_3` |

- Sil 12-12: los tratamientos previos de Primera visita llevan la misma linea que el plan (dosis, via, pauta del catalogo comun con «Otra pauta»), sin induccion.
- Via: `SC`, `IV`, `Oral`, `IM` u `Otra`; se propone al elegir la presentacion solo si la AEMPS da una unica via; editable. Pauta: el codigo del catalogo comun; `Pauta_Otro` solo si la pauta es `OTRO`. Nunca se propone la pauta. Vacio = no consta.
- Las 18 columnas `Previo_*` antiguas (farmaco y dosis) no se mueven. En Seguimiento no hay previos: las 27 salen vacias.
- La nota TXT escribe la pauta del previo como la del plan. El Excel pasa de 619 a 646 columnas; la demo se regenera con `node scripts/generar_excel_demo_reuma.mjs` (las 27, vacias).

## #1062 tramo 2c — datos de los formularios que no llegaban (04-12-2026)

- El contrato pasa de `534` a `579` columnas; las 45 nuevas van al final (seccion 3.7). `MDA_Criterios_Cumplidos` sigue en la 534.
- Comorbilidades nuevas en Primera visita y Seguimiento: hidradenitis supurativa y esteatosis hepatica (Sil, lista unica A5).
- La demo `data/Hub_Clinico_Maestro_V2_DEMO.xlsx` incorpora las 45 cabeceras.

## Excel de demo a 619 columnas, Badajoz y Candelaria (09-12-2026)

- Sil 09-12: la demo del 04-12 es correcta; solo se le añaden al final las columnas 580-619. Las 579 primeras no cambian (huellas en `tools/fixtures/reuma_excel_demo/base_20261204.json`).
- Se genera con `node scripts/generar_excel_demo_reuma.mjs` (determinista; cabeceras = 220 de `Hub_Clinico_Maestro.xlsx` + `FINAL_V2_EXPORT_HEADERS`). Sale `data/Hub_Clinico_Maestro_V2_DEMO.xlsx` (Extremadura, `Codigo_Consulta` vacio en EspA/APs) y `data/Hub_Clinico_Maestro_V2_DEMO_Candelaria.xlsx` (`X-REU-SPA`, con una visita desmarcada por hoja). `scripts/generate_demo_db.py` queda desfasado (497 columnas): no usarlo.
- Datos nuevos inventados: CIE-10 por hoja, fecha de nacimiento por paciente, BASFI solo en EspA, colesterol y trigliceridos en la 1.a y 3.a visita. Via e induccion vacias: la demo no tiene farmacos en las lineas estructuradas y nunca se deducen del texto.
- `tools/reuma_excel_demo_check.mjs` (en CI) falla si el exportador gana columnas y la demo no se regenera.
