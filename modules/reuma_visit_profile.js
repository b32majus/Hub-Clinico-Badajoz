// REU-06. Perfil físico vigente. El orden pertenece al adaptador, nunca a la captura.
(function (root) {
    'use strict';
    const version = 'reuma-v2.646.1';
    const hojas = Object.freeze(['AR', 'APS', 'ESPA', 'LES', 'SJOGREN']);
    const cabeceras = Object.freeze([
        "ID_Paciente",
        "Nombre_Paciente",
        "Sexo",
        "Fecha_Visita",
        "Tipo_Visita",
        "Profesional",
        "Diagnostico_Primario",
        "Diagnostico_Secundario",
        "HLA_B27",
        "FR",
        "APCC",
        "Inicio_Sintomas",
        "Inicio_Psoriasis",
        "Dolor_Axial",
        "Rigidez_Matutina",
        "Duracion_Rigidez",
        "Irradiacion_Nalgas",
        "Clinica_Axial_Presente",
        "NAD_hombro_derecho",
        "NAD_hombro_izquierdo",
        "NAD_codo_derecho",
        "NAD_codo_izquierdo",
        "NAD_muneca_derecha",
        "NAD_muneca_izquierda",
        "NAD_rodilla_derecha",
        "NAD_rodilla_izquierda",
        "NAD_mcf1_derecha",
        "NAD_mcf2_derecha",
        "NAD_mcf3_derecha",
        "NAD_mcf4_derecha",
        "NAD_mcf5_derecha",
        "NAD_mcf1_izquierda",
        "NAD_mcf2_izquierda",
        "NAD_mcf3_izquierda",
        "NAD_mcf4_izquierda",
        "NAD_mcf5_izquierda",
        "NAD_ifp1_derecha",
        "NAD_ifp2_derecha",
        "NAD_ifp3_derecha",
        "NAD_ifp4_derecha",
        "NAD_ifp5_derecha",
        "NAD_ifp1_izquierda",
        "NAD_ifp2_izquierda",
        "NAD_ifp3_izquierda",
        "NAD_ifp4_izquierda",
        "NAD_ifp5_izquierda",
        "NAT_hombro_derecho",
        "NAT_hombro_izquierdo",
        "NAT_codo_derecho",
        "NAT_codo_izquierdo",
        "NAT_muneca_derecha",
        "NAT_muneca_izquierda",
        "NAT_rodilla_derecha",
        "NAT_rodilla_izquierda",
        "NAT_mcf1_derecha",
        "NAT_mcf2_derecha",
        "NAT_mcf3_derecha",
        "NAT_mcf4_derecha",
        "NAT_mcf5_derecha",
        "NAT_mcf1_izquierda",
        "NAT_mcf2_izquierda",
        "NAT_mcf3_izquierda",
        "NAT_mcf4_izquierda",
        "NAT_mcf5_izquierda",
        "NAT_ifp1_derecha",
        "NAT_ifp2_derecha",
        "NAT_ifp3_derecha",
        "NAT_ifp4_derecha",
        "NAT_ifp5_derecha",
        "NAT_ifp1_izquierda",
        "NAT_ifp2_izquierda",
        "NAT_ifp3_izquierda",
        "NAT_ifp4_izquierda",
        "NAT_ifp5_izquierda",
        "DACT_dedo1_mano_derecha",
        "DACT_dedo2_mano_derecha",
        "DACT_dedo3_mano_derecha",
        "DACT_dedo4_mano_derecha",
        "DACT_dedo5_mano_derecha",
        "DACT_dedo1_mano_izquierda",
        "DACT_dedo2_mano_izquierda",
        "DACT_dedo3_mano_izquierda",
        "DACT_dedo4_mano_izquierda",
        "DACT_dedo5_mano_izquierda",
        "DACT_dedo1_pie_derecho",
        "DACT_dedo2_pie_derecho",
        "DACT_dedo3_pie_derecho",
        "DACT_dedo4_pie_derecho",
        "DACT_dedo5_pie_derecho",
        "DACT_dedo1_pie_izquierdo",
        "DACT_dedo2_pie_izquierdo",
        "DACT_dedo3_pie_izquierdo",
        "DACT_dedo4_pie_izquierdo",
        "DACT_dedo5_pie_izquierdo",
        "NAD_Total",
        "NAT_Total",
        "Dactilitis_Total",
        "Peso",
        "Talla",
        "IMC",
        "TA",
        "EVA_Global",
        "EVA_Dolor",
        "EVA_Fatiga",
        "Rigidez_Matutina_Min",
        "Dolor_Nocturno",
        "Psoriasis_Cuero_Cabelludo",
        "Psoriasis_Ungueal",
        "Psoriasis_Extensora",
        "Psoriasis_Pliegues",
        "Psoriasis_Palmoplantar",
        "ExtraArticular_Digestiva",
        "ExtraArticular_Uveitis",
        "ExtraArticular_Psoriasis",
        "Comorbilidad_HTA",
        "Comorbilidad_DM",
        "Comorbilidad_DLP",
        "Comorbilidad_ECV",
        "Comorbilidad_Gastritis",
        "Comorbilidad_Obesidad",
        "Comorbilidad_Osteoporosis",
        "Comorbilidad_Gota",
        "AF_Psoriasis",
        "AF_Artritis",
        "AF_EII",
        "AF_Uveitis",
        "Toxico_Tabaco",
        "Toxico_Tabaco_Desc",
        "Toxico_Alcohol",
        "Toxico_Alcohol_Desc",
        "Toxico_Drogas",
        "Toxico_Drogas_Desc",
        "Entesitis_Aquiles_Der",
        "Entesitis_Fascia_Der",
        "Entesitis_Epicondilo_Lat_Der",
        "Entesitis_Epicondilo_Med_Der",
        "Entesitis_Trocanter_Der",
        "Entesitis_Aquiles_Izq",
        "Entesitis_Fascia_Izq",
        "Entesitis_Epicondilo_Lat_Izq",
        "Entesitis_Epicondilo_Med_Izq",
        "Entesitis_Trocanter_Izq",
        "Otras_Entesitis",
        "PCR",
        "VSG",
        "Otros_Hallazgos_Analitica",
        "Hallazgos_Radiografia",
        "Hallazgos_RMN",
        "BASDAI_P1",
        "BASDAI_P2",
        "BASDAI_P3",
        "BASDAI_P4",
        "BASDAI_P5",
        "BASDAI_P6",
        "BASDAI_Result",
        "ASDAS_Dolor_Espalda",
        "ASDAS_Duracion_Rigidez",
        "ASDAS_EVA_Global",
        "ASDAS_CRP_Result",
        "ASDAS_ESR_Result",
        "Schober",
        "Rotacion_Cervical",
        "Distancia_OP",
        "Distancia_TP",
        "Expansion_Toracica",
        "Distancia_Intermaleolar",
        "PASI_Score",
        "BSA_Percentage",
        "Psoriasis_Descripcion",
        "HAQ_Vestirse",
        "HAQ_Levantarse",
        "HAQ_Comer",
        "HAQ_Caminar",
        "HAQ_Higiene",
        "HAQ_Alcanzar",
        "HAQ_Agarrar",
        "HAQ_Actividades",
        "HAQ_Total",
        "LEI_Epicondilo_Lat_Izq",
        "LEI_Epicondilo_Lat_Der",
        "LEI_Epicondilo_Med_Izq",
        "LEI_Epicondilo_Med_Der",
        "LEI_Aquiles_Izq",
        "LEI_Aquiles_Der",
        "LEI_Score",
        "MDA_NAT",
        "MDA_NAD",
        "MDA_PASI",
        "MDA_Dolor",
        "MDA_Global",
        "MDA_HAQ",
        "MDA_Entesitis",
        "MDA_Cumple",
        "RAPID3_Funcion",
        "RAPID3_Dolor",
        "RAPID3_Global",
        "RAPID3_Score",
        "Tratamiento_Actual",
        "Fecha_Inicio_Tratamiento",
        "Decision_Terapeutica_PV",
        "Continuar_Adherencia",
        "Continuar_Ajuste_Terapeutico",
        "Cambio_Motivo",
        "Cambio_Efectos_Adversos",
        "Cambio_Descripcion_Efectos",
        "Cambio_Sistemico_Farmaco",
        "Cambio_Sistemico_Dosis",
        "Cambio_FAME_Farmaco",
        "Cambio_FAME_Dosis",
        "Cambio_Biologico_Farmaco",
        "Cambio_Biologico_Dosis",
        "Decision_Terapeutica_SEG",
        "Trat_Sistemico",
        "Trat_Sistemico_Dosis",
        "Trat_FAME",
        "Trat_FAME_Dosis",
        "Trat_Biologico",
        "Trat_Biologico_Dosis",
        "Fecha_Proxima_Revision",
        "Comentarios_Adicionales",
        "Trat_Sistemico_2",
        "Trat_Sistemico_Dosis_2",
        "Trat_Sistemico_3",
        "Trat_Sistemico_Dosis_3",
        "Trat_FAME_2",
        "Trat_FAME_Dosis_2",
        "Trat_FAME_3",
        "Trat_FAME_Dosis_3",
        "Trat_Biologico_2",
        "Trat_Biologico_Dosis_2",
        "Trat_Biologico_3",
        "Trat_Biologico_Dosis_3",
        "Cambio_Sistemico_Farmaco_2",
        "Cambio_Sistemico_Dosis_2",
        "Cambio_Sistemico_Farmaco_3",
        "Cambio_Sistemico_Dosis_3",
        "Cambio_FAME_Farmaco_2",
        "Cambio_FAME_Dosis_2",
        "Cambio_FAME_Farmaco_3",
        "Cambio_FAME_Dosis_3",
        "Cambio_Biologico_Farmaco_2",
        "Cambio_Biologico_Dosis_2",
        "Cambio_Biologico_Farmaco_3",
        "Cambio_Biologico_Dosis_3",
        "Previo_Sistemico_1",
        "Previo_Sistemico_Dosis_1",
        "Previo_Sistemico_2",
        "Previo_Sistemico_Dosis_2",
        "Previo_Sistemico_3",
        "Previo_Sistemico_Dosis_3",
        "Previo_FAME_1",
        "Previo_FAME_Dosis_1",
        "Previo_FAME_2",
        "Previo_FAME_Dosis_2",
        "Previo_FAME_3",
        "Previo_FAME_Dosis_3",
        "Previo_Biologico_1",
        "Previo_Biologico_Dosis_1",
        "Previo_Biologico_2",
        "Previo_Biologico_Dosis_2",
        "Previo_Biologico_3",
        "Previo_Biologico_Dosis_3",
        "Psoriasis_Sistemico_1",
        "Psoriasis_Sistemico_Dosis_1",
        "Psoriasis_Sistemico_2",
        "Psoriasis_Sistemico_Dosis_2",
        "Psoriasis_Sistemico_3",
        "Psoriasis_Sistemico_Dosis_3",
        "ANA",
        "NAD28",
        "NAT28",
        "DAS28_CRP_Result",
        "DAS28_ESR_Result",
        "CDAI_Result",
        "SDAI_Result",
        "EVA_Medico",
        "ACR_Articulaciones",
        "ACR_Serologia",
        "ACR_Reactantes",
        "ACR_Duracion",
        "ACR_Total",
        "ACR_Resultado_Texto",
        "Rigidez_Matutina_AR",
        "Nodulos_Reumatoideos",
        "Nodulos_Localizacion",
        "Erosiones_Radiologicas",
        "Erosiones_Descripcion",
        "ExtraAR_Pulmonar_NIU",
        "ExtraAR_Pulmonar_NINE",
        "ExtraAR_Nodulos_Pulmonares",
        "ExtraAR_Derrame_Pleural",
        "ExtraAR_Epiescleritis",
        "ExtraAR_Escleritis",
        "ExtraAR_Queratitis",
        "ExtraAR_Vasculitis",
        "ExtraAR_Anemia",
        "ExtraAR_Felty",
        "ExtraAR_Neuropatia",
        "ExtraAR_Compresion_Medular",
        "ExtraAR_Pericarditis",
        "ExtraAR_Amiloidosis",
        "Sjogren_Ocular",
        "Sjogren_Oral",
        "MDHAQ_A",
        "MDHAQ_B",
        "MDHAQ_C",
        "MDHAQ_D",
        "MDHAQ_E",
        "MDHAQ_F",
        "MDHAQ_G",
        "MDHAQ_H",
        "MDHAQ_I",
        "MDHAQ_J",
        "RAPID3_Categoria",
        "Maniobras_Sacroiliacas",
        "Comentarios_Sacroiliacas",
        "ASAS_Lumbalgia_3m",
        "ASAS_Criterios_Cumplidos",
        "ASAS_Resultado",
        "CASPAR_Puntuacion",
        "CASPAR_Resultado",
        "Fecha_Diagnostico",
        "Estado_Prebiologico_Final",
        "Fecha_Validacion_Prebiologico",
        "Profesional_Validador",
        "Decision_Clinica_Manual",
        "Hemograma_Solicitado",
        "Hemograma_Fecha_Solicitud",
        "Hemograma_Recibido",
        "Hemograma_Fecha_Recepcion",
        "Hemograma_Correcto",
        "Hemograma_Observaciones",
        "Bioquimica_Solicitada",
        "Bioquimica_Fecha_Solicitud",
        "Bioquimica_Recibida",
        "Bioquimica_Fecha_Recepcion",
        "Bioquimica_Correcta",
        "Bioquimica_Observaciones",
        "Serologias_Solicitadas",
        "Serologias_Fecha_Solicitud",
        "Serologias_Recibidas",
        "Serologias_Fecha_Recepcion",
        "Serologias_Correctas",
        "Serologias_Observaciones",
        "IGRA_Mantoux_Solicitado",
        "IGRA_Mantoux_Tipo",
        "IGRA_Mantoux_Fecha_Solicitud",
        "IGRA_Mantoux_Recibido",
        "IGRA_Mantoux_Fecha_Recepcion",
        "IGRA_Mantoux_Resultado",
        "IGRA_Mantoux_Observaciones",
        "Rx_Torax_Solicitada",
        "Rx_Torax_Fecha_Solicitud",
        "Rx_Torax_Recibida",
        "Rx_Torax_Fecha_Recepcion",
        "Rx_Torax_Correcta",
        "Rx_Torax_Observaciones",
        "Vacunacion_Revisada",
        "Vacunacion_OK",
        "Medicina_Preventiva_Requiere_Derivacion",
        "Medicina_Preventiva_Derivada",
        "Medicina_Preventiva_Fecha_Derivacion",
        "Vacunas_Pendientes",
        "Vacunacion_Observaciones",
        "Observaciones_Prebiologico",
        "SLEDAI",
        "SLEDAI_2K",
        "SLICC_SDI",
        "Dosis_Prednisona",
        "Brote_Actual",
        "Tipo_Brote",
        "Actividad_Global_Medico",
        "Actividad_Global_Paciente",
        "LES_Cutaneo",
        "LES_Articular",
        "LES_Renal",
        "LES_Neurologico",
        "LES_Hematologico",
        "LES_Seroso",
        "LES_Cardiopulmonar",
        "LES_Vascular",
        "LES_Ocular",
        "LES_Otros",
        "LES_Manifestaciones_Descripcion",
        "ANA_LES",
        "Anti_DNA",
        "Anti_Sm",
        "Anti_Ro",
        "Anti_La",
        "C3",
        "C4",
        "Proteinuria_LES",
        "Sedimento_Urinario_LES",
        "Creatinina_LES",
        "PCR_LES",
        "VSG_LES",
        "Hemograma_Alteraciones_LES",
        "Otros_Hallazgos_Analitica_LES",
        "EVA_Dolor_LES",
        "EVA_Fatiga_LES",
        "EVA_Global_LES",
        "Calidad_Vida_Comentario_LES",
        "sledaiSeizure",
        "sledaiPsychosis",
        "sledaiOrganicBrainSyndrome",
        "sledaiVisualDisturbance",
        "sledaiCranialNerveDisorder",
        "sledaiLupusHeadache",
        "sledaiCVA",
        "sledaiVasculitis",
        "sledaiArthritis",
        "sledaiMyositis",
        "sledaiUrinaryCasts",
        "sledaiHematuria",
        "sledaiProteinuria",
        "sledaiPyuria",
        "sledaiRash",
        "sledaiAlopecia",
        "sledaiMucosalUlcers",
        "sledaiPleurisy",
        "sledaiPericarditis",
        "sledaiLowComplement",
        "sledaiIncreasedDNABinding",
        "sledaiFever",
        "sledaiThrombocytopenia",
        "sledaiLeukopenia",
        "sliccOcular",
        "sliccNeuropsychiatric",
        "sliccRenal",
        "sliccPulmonary",
        "sliccCardiovascular",
        "sliccPeripheralVascular",
        "sliccGastrointestinal",
        "sliccMusculoskeletal",
        "sliccSkin",
        "sliccEndocrineDiabetes",
        "sliccGonadal",
        "sliccMalignancy",
        "ESSPRI_Sequedad",
        "ESSPRI_Fatiga",
        "ESSPRI_Dolor",
        "ESSPRI_Result",
        "ESSDAI_Result",
        "EVA_Sequedad_Oral",
        "EVA_Sequedad_Ocular",
        "EVA_Fatiga_Sjogren",
        "EVA_Dolor_Sjogren",
        "EVA_Global_Sjogren",
        "Sjogren_Ocular_Man",
        "Sjogren_Oral_Man",
        "Sjogren_Glandular",
        "Sjogren_Articular_Man",
        "Sjogren_Cutaneo",
        "Sjogren_Pulmonar",
        "Sjogren_Renal",
        "Sjogren_Neurologico",
        "Sjogren_Hematologico",
        "Sjogren_Linfoma_Riesgo",
        "Sjogren_Manifestaciones_Descripcion",
        "ANA_Sjogren",
        "FR_Sjogren",
        "Anti_Ro_Sjogren",
        "Anti_La_Sjogren",
        "C3_Sjogren",
        "C4_Sjogren",
        "Crioglobulinas",
        "Proteinograma",
        "Biopsia_Glandula_Salival",
        "Test_Schirmer",
        "Tincion_Ocular",
        "Flujo_Salival",
        "Ecografia_Glandular",
        "PCR_Sjogren",
        "VSG_Sjogren",
        "Otros_Hallazgos_Analitica_Sjogren",
        "Trat_Sintomatico_Sequedad",
        "Trat_Sintomatico_Sequedad_Dosis",
        "Trat_Inmunomodulador",
        "Trat_Inmunomodulador_Dosis",
        "essdaiConstitutional",
        "essdaiLymphadenopathy",
        "essdaiGlandular",
        "essdaiArticular",
        "essdaiCutaneous",
        "essdaiPulmonary",
        "essdaiRenal",
        "essdaiMuscular",
        "essdaiPeripheralNervousSystem",
        "essdaiCentralNervousSystem",
        "essdaiHematological",
        "essdaiBiological",
        "DAPSA_Result",
        "DAPSA_NAD68",
        "DAPSA_NAT66",
        "DAPSA_EVA_Dolor_Paciente",
        "DAPSA_EVA_Global_Paciente",
        "DAPSA_PCR",
        "Trat_Sistemico_Pauta_1",
        "Trat_Sistemico_Pauta_Otro_1",
        "Trat_Sistemico_Pauta_2",
        "Trat_Sistemico_Pauta_Otro_2",
        "Trat_Sistemico_Pauta_3",
        "Trat_Sistemico_Pauta_Otro_3",
        "Trat_FAME_Pauta_1",
        "Trat_FAME_Pauta_Otro_1",
        "Trat_FAME_Pauta_2",
        "Trat_FAME_Pauta_Otro_2",
        "Trat_FAME_Pauta_3",
        "Trat_FAME_Pauta_Otro_3",
        "Trat_Biologico_Pauta_1",
        "Trat_Biologico_Pauta_Otro_1",
        "Trat_Biologico_Pauta_2",
        "Trat_Biologico_Pauta_Otro_2",
        "Trat_Biologico_Pauta_3",
        "Trat_Biologico_Pauta_Otro_3",
        "Cambio_Sistemico_Pauta_1",
        "Cambio_Sistemico_Pauta_Otro_1",
        "Cambio_Sistemico_Pauta_2",
        "Cambio_Sistemico_Pauta_Otro_2",
        "Cambio_Sistemico_Pauta_3",
        "Cambio_Sistemico_Pauta_Otro_3",
        "Cambio_FAME_Pauta_1",
        "Cambio_FAME_Pauta_Otro_1",
        "Cambio_FAME_Pauta_2",
        "Cambio_FAME_Pauta_Otro_2",
        "Cambio_FAME_Pauta_3",
        "Cambio_FAME_Pauta_Otro_3",
        "Cambio_Biologico_Pauta_1",
        "Cambio_Biologico_Pauta_Otro_1",
        "Cambio_Biologico_Pauta_2",
        "Cambio_Biologico_Pauta_Otro_2",
        "Cambio_Biologico_Pauta_3",
        "Cambio_Biologico_Pauta_Otro_3",
        "MDA_Criterios_Cumplidos",
        "ASAS_Criterio_Inicio_Antes_40",
        "ASAS_Criterio_Comienzo_Insidioso",
        "ASAS_Criterio_Mejoria_Ejercicio",
        "ASAS_Criterio_No_Mejoria_Reposo",
        "ASAS_Criterio_Dolor_Nocturno",
        "CASPAR_Psoriasis_Actual",
        "CASPAR_Historia_Personal_Psoriasis",
        "CASPAR_Historia_Familiar_Psoriasis",
        "CASPAR_Dactilitis",
        "CASPAR_Distrofia_Ungueal",
        "CASPAR_FR_Negativo",
        "CASPAR_Formacion_Osea_Yuxtaarticular",
        "HAQ_Ayuda_Vestirse",
        "HAQ_Ayuda_Levantarse",
        "HAQ_Ayuda_Comer",
        "HAQ_Ayuda_Caminar",
        "HAQ_Ayuda_Higiene",
        "HAQ_Ayuda_Alcanzar",
        "HAQ_Ayuda_Prension",
        "HAQ_Ayuda_Actividades",
        "Psoriasis_Topico_1",
        "Psoriasis_Topico_Dosis_1",
        "Psoriasis_Topico_2",
        "Psoriasis_Topico_Dosis_2",
        "Psoriasis_Topico_3",
        "Psoriasis_Topico_Dosis_3",
        "Psoriasis_Fototerapia_1",
        "Psoriasis_Fototerapia_Dosis_1",
        "Psoriasis_Fototerapia_2",
        "Psoriasis_Fototerapia_Dosis_2",
        "Psoriasis_Fototerapia_3",
        "Psoriasis_Fototerapia_Dosis_3",
        "PCR_Unidad",
        "Flexion_Cervical",
        "Apofisalgia",
        "Hallazgos_Piel_Ojos",
        "Otras_Exploraciones",
        "Dolor_Periferico_Descripcion",
        "DAPSA_Categoria",
        "Estado_Prebiologico_Analitica",
        "Estado_Prebiologico_Medicina_Preventiva",
        "Comorbilidad_Hidradenitis",
        "Comorbilidad_Esteatosis",
        "Sin_Cambios_Manifestaciones",
        "Sin_Cambios_Comorbilidades",
        "Codigo_CIE10",
        "Fecha_Nacimiento",
        "BASFI_P1",
        "BASFI_P2",
        "BASFI_P3",
        "BASFI_P4",
        "BASFI_P5",
        "BASFI_P6",
        "BASFI_P7",
        "BASFI_P8",
        "BASFI_P9",
        "BASFI_P10",
        "BASFI_Result",
        "Colesterol_Total",
        "Trigliceridos",
        "Trat_Sistemico_Via_1",
        "Trat_Sistemico_Via_2",
        "Trat_Sistemico_Via_3",
        "Trat_FAME_Via_1",
        "Trat_FAME_Via_2",
        "Trat_FAME_Via_3",
        "Trat_Biologico_Via_1",
        "Trat_Biologico_Via_2",
        "Trat_Biologico_Via_3",
        "Cambio_Sistemico_Via_1",
        "Cambio_Sistemico_Via_2",
        "Cambio_Sistemico_Via_3",
        "Cambio_FAME_Via_1",
        "Cambio_FAME_Via_2",
        "Cambio_FAME_Via_3",
        "Cambio_Biologico_Via_1",
        "Cambio_Biologico_Via_2",
        "Cambio_Biologico_Via_3",
        "Trat_Biologico_Induccion_1",
        "Trat_Biologico_Induccion_2",
        "Trat_Biologico_Induccion_3",
        "Cambio_Biologico_Induccion_1",
        "Cambio_Biologico_Induccion_2",
        "Cambio_Biologico_Induccion_3",
        "Codigo_Consulta",
        "Previo_Sistemico_Via_1",
        "Previo_Sistemico_Pauta_1",
        "Previo_Sistemico_Pauta_Otro_1",
        "Previo_Sistemico_Via_2",
        "Previo_Sistemico_Pauta_2",
        "Previo_Sistemico_Pauta_Otro_2",
        "Previo_Sistemico_Via_3",
        "Previo_Sistemico_Pauta_3",
        "Previo_Sistemico_Pauta_Otro_3",
        "Previo_FAME_Via_1",
        "Previo_FAME_Pauta_1",
        "Previo_FAME_Pauta_Otro_1",
        "Previo_FAME_Via_2",
        "Previo_FAME_Pauta_2",
        "Previo_FAME_Pauta_Otro_2",
        "Previo_FAME_Via_3",
        "Previo_FAME_Pauta_3",
        "Previo_FAME_Pauta_Otro_3",
        "Previo_Biologico_Via_1",
        "Previo_Biologico_Pauta_1",
        "Previo_Biologico_Pauta_Otro_1",
        "Previo_Biologico_Via_2",
        "Previo_Biologico_Pauta_2",
        "Previo_Biologico_Pauta_Otro_2",
        "Previo_Biologico_Via_3",
        "Previo_Biologico_Pauta_3",
        "Previo_Biologico_Pauta_Otro_3"
    ]);
    const unidades = {
        Peso: 'kg', Talla: 'cm', IMC: 'kg/m²', Rigidez_Matutina_Min: 'min',
        Schober: 'cm', Distancia_OP: 'cm', Distancia_TP: 'cm', Expansion_Toracica: 'cm',
        Distancia_Intermaleolar: 'cm', Flexion_Cervical: 'cm', Rotacion_Cervical: '°',
        Dosis_Prednisona: 'mg/día', Duracion_Rigidez: 'min', Rigidez_Matutina_AR: 'min',
        TA: 'mmHg', DAPSA_PCR: '@pcr_unidad',
        PCR: '@pcr_unidad', PCR_LES: 'mg/L', PCR_Sjogren: 'mg/L', VSG: 'mm/h',
        VSG_LES: 'mm/h', VSG_Sjogren: 'mm/h', Creatinina_LES: 'mg/dL',
        Colesterol_Total: 'mg/dL', Trigliceridos: 'mg/dL', BSA_Percentage: '%'
    };
    const roles = { Previo: 'llegada', Trat: 'plan', Cambio: 'cambio' };
    const ausencia = Object.freeze(['', 'ND', 'NA']);
    function campo(destino, i) {
        const tx = /^(Trat|Previo|Cambio)_(Sistemico|FAME|Biologico)(?:_(Farmaco|Dosis|Via|Pauta_Otro|Pauta|Induccion))?(?:_(\d))?$/.exec(destino);
        const rol = tx && roles[tx[1]];
        const clave = tx ? ['tratamiento', rol, tx[2], tx[4] || '1', tx[3] || 'farmaco'].join('.') : destino;
        const visita = /^(Cambio_|Continuar_)|_SEG$/.test(destino) ? 'SEG'
            : rol || /_PV$/.test(destino) ? 'PV' : 'PV/SEG';
        // Tipo de transporte. Un literal histórico se guarda sin reinterpretarlo.
        const unidad = unidades[destino] || null;
        let tipo = 'literal';
        if (/Fecha_|^Inicio_(Sintomas|Psoriasis)$/.test(destino)) tipo = 'fecha';
        else if (destino === 'TA') tipo = 'literal';
        else if (unidad || /^(EVA_|BASFI_|BASDAI_|ASDAS_|ESSPRI_|DAPSA_|MDHAQ_|Actividad_Global_|NAD28$|NAT28$|C[34]$|SLEDAI_2K$|SLICC_SDI$|MDA_Criterios_Cumplidos$|CASPAR_Puntuacion$)|_(Score|Result|Total)$/.test(destino)) tipo = 'numero';
        else if (/^(NAD_|NAT_|DACT_|Comorbilidad_|AF_|sledai|essdai|slicc|Decision_|Diagnostico_Primario|Codigo_|Sexo$|Tipo_Visita|PCR_Unidad)/.test(destino) ||
            /^(HLA_B27$|FR$|APCC$|ANA$|ExtraAR_|Entesitis_|ExtraArticular_|Estado_Prebiologico_|Sin_Cambios_|Brote_Actual$|Tipo_Brote$|LEI_|HAQ_Ayuda_|ASAS_Criterio_|CASPAR_)/.test(destino) ||
            /^(LES_|Sjogren_)(?!Manifestaciones_Descripcion)|_(Solicitad[ao]s?|Recibid[ao]s?|Correct[ao]s?)$/.test(destino)) tipo = 'codigo';
        return Object.freeze({ clave: clave.toLowerCase(), tipo, ausencia, unidad, visita, destino, columna: i + 1 });
    }
    const campos = Object.freeze(cabeceras.map(campo));
    // Lectura de REU-07. Frente a V2, esta plantilla
    // añade una celda al final, en las cinco hojas y para ambas visitas.
    const revision = 'reuma-reu07.1';
    const situaciones = Object.freeze(['En estudio', 'Diagnóstico conocido', 'Confirmado en esta visita']);
    const columnaSituacion = Object.freeze({
        clave: 'situacion_diagnostica', tipo: 'codigo', ausencia: Object.freeze(['']),
        unidad: null, visita: 'PV/SEG', destino: 'Situacion_Diagnostica',
        columna: campos.length + 1, opciones: situaciones
    });
    // Salida completa actual de la visita. Las magnitudes exactas ya presentes siguen
    // en sus columnas. Un límite nunca pasa por una columna usada por los índices.
    const manual = 'reuma-reu08.1';

    const indicadores = ['Anemia','Leucopenia','Linfopenia','Trombocitopenia','Otras','Sin_hallazgos'];
    const sedimento = ['Hematuria','Leucocituria','Cilindros','Otros','Sin_hallazgos','No_realizado'];
    const metodos = ['24 h','Cociente','Pendiente','No realizado'];
    const unidadesCociente = ['mg/g','mg/mmol','g/g'];
    const filtrados = ['CKD-EPI','MDRD','Otro'];
    const cotas = ['<','≤','>','≥'];
    const estadosLab = ['Pendiente','No realizado','No consta'];
    const medidas = [
        ['PCR','PCR','', 'pcrValue','pcr'],
        ['VSG','VSG','mm/h','vsgValue','vsg'],
        ['Hemoglobina','Hemoglobina','g/dL'],
        ['Leucocitos','Leucocitos','/µL'],
        ['Plaquetas','Plaquetas','/µL'],
        ['Colesterol_Total','Colesterol total','mg/dL','colesterolTotal','colesterolTotal'],
        ['Trigliceridos','Triglicéridos','mg/dL','trigliceridos','trigliceridos'],
        ['Creatinina','Creatinina','mg/dL'],
        ['Filtrado','Filtrado estimado','mL/min/1,73 m²'],
        ['Proteinas_24h','Proteínas en 24 h','mg/24 h'],
        ['Cociente_PC','Cociente proteína/creatinina','']
    ].map(([clave,nombre,unidad,id,dato],i)=>({
        clave,nombre,unidad,id,dato,grupo:i<9?'Sangre':'Orina',
        valor:id?clave+'_Limite':clave,estado:clave+'_Estado'
    }));
    const flags = (prefijo, lista) => lista.map(x=>prefijo+'_'+x);
    const hem = flags('Hemograma',indicadores), sed = flags('Sedimento',sedimento);
    const columnasLab = Object.freeze([
        'Acto_ID', 'Sangre_ID','Sangre_Fecha','Sangre_Hora','Sangre_Revisada_ID',
        ...medidas.slice(0,9).flatMap(m=>[m.estado,m.valor]),
        ...hem,'Filtrado_Metodo','Orina_ID','Orina_Fecha','Orina_Hora','Orina_Revisada_ID',
        'Proteinuria_Metodo',...medidas.slice(9).flatMap(m=>[m.estado,m.valor]),
        'Cociente_PC_Unidad',...sed
    ]);
    const cabManual = Object.freeze([...cabeceras,columnaSituacion.destino,...columnasLab]);
    if (new Set(cabManual).size !== cabManual.length) throw Error('Cabeceras duplicadas en analítica');
    const presentes = v => v !== null && v !== undefined && String(v).trim() !== '';
    const numero = v => /^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(String(v)) && Number.isFinite(Number(String(v).replace(',','.')));
    const validoId = v => typeof v === 'string' && /^[a-zA-Z][a-zA-Z0-9_-]{1,63}$/.test(v);
    function fechaLab(raw) {
        if (!presentes(raw)) return '';
        const s=String(raw).trim();
        if (typeof raw==='number' && raw>=61 && raw<73416) return new Date((Math.floor(raw)-25569)*86400000).toISOString().slice(0,10);
        const iso=s.replace(/^(\d\d)\/(\d\d)\/(\d{4})$/,'$3-$2-$1');
        if (!/^\d{4}-\d\d-\d\d$/.test(iso)) return '';
        const d=new Date(iso+'T00:00:00Z');
        return !isNaN(d) && d.toISOString().slice(0,10)===iso ? iso : '';
    }
    function horaLab(v) {
        if (!presentes(v)) return '';
        if (typeof v==='number' && v>=0 && v<1) {
            const n=Math.round(v*1440);
            return [Math.floor(n/60),n%60].map(x=>String(x).padStart(2,'0')).join(':');
        }
        return /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : '';
    }
    function validarLab(a,d) {
        if (!a || Object.keys(a).some(k=>!columnasLab.includes(k))) return 'Analítica sin destino en la plantilla';
        for(const k of ['Acto_ID','Sangre_ID','Orina_ID','Sangre_Revisada_ID','Orina_Revisada_ID']) {
            if (presentes(a[k]) && !validoId(a[k])) return 'Identificador de muestra no válido';
        }
        if (!a.Acto_ID) return 'Falta identificar la visita';
        for (const grupo of ['Sangre','Orina']) {
            const fecha=a[grupo+'_Fecha'],hora=a[grupo+'_Hora'];
            if (fecha && !fechaLab(fecha)) return 'Fecha de muestra no válida';
            if (hora && (!fecha || !horaLab(hora))) return 'Indica la fecha de la muestra o retira la hora';
            const hayDatos = medidas.some(m=>m.grupo===grupo && a[m.estado]) ||
                (grupo==='Sangre'?hem.some(k=>a[k]):sed.some(k=>a[k]) || a.Proteinuria_Metodo);
            if ((fecha || hora || hayDatos) && !a[grupo+'_ID']) return 'Falta identificar la muestra';
            if (a[grupo+'_Revisada_ID'] && a[grupo+'_ID']) return 'Revisa la muestra anterior o registra una nueva sin mezclar ambas';
        }
        for(const m of medidas) {
            const est=a[m.estado] || '', v=a[m.valor], limite=cotas.includes(est);
            const exacto=m.id && presentes(d[m.dato]);
            if (exacto && (est!=='Exacto' || presentes(v) || !numero(d[m.dato]))) return 'Revisa '+m.nombre;
            if (est && !['Exacto',...cotas,...estadosLab].includes(est)) return 'Estado de resultado no válido';
            if ((limite || (est==='Exacto' && !m.id)) !== presentes(v) ||
                (m.id && est==='Exacto' && !exacto) || (presentes(v) && !numero(v))) return 'Completa o retira '+m.nombre;
        }
        if (d.pcrUnit && !['mg/L','mg/dL'].includes(d.pcrUnit)) return 'Unidad de PCR no válida';
        if (a.Filtrado_Metodo && (!filtrados.includes(a.Filtrado_Metodo) || !presentes(a.Filtrado))) return 'Revisa el método del filtrado';
        if (a.Proteinuria_Metodo && !metodos.includes(a.Proteinuria_Metodo)) return 'Método de proteinuria no válido';
        const ratio=a.Proteinuria_Metodo==='Cociente', diaria=a.Proteinuria_Metodo==='24 h';
        if (ratio!==presentes(a.Cociente_PC) || diaria!==presentes(a.Proteinas_24h) ||
            (!ratio && (a.Cociente_PC_Estado || a.Cociente_PC_Unidad)) || (!diaria && a.Proteinas_24h_Estado))
            return 'Revisa el método y el valor de proteinuria';
        if (ratio && !unidadesCociente.includes(a.Cociente_PC_Unidad)) return 'Indica la unidad del cociente';
        for (const grupo of [hem,sed]) {
            if (grupo.some(k=>presentes(a[k]) && a[k]!=='SI')) return 'Hallazgo no reconocido';
            const sel=grupo.filter(k=>a[k]);
            if (sel.length>1 && sel.some(k=>/Sin_hallazgos|No_realizado/.test(k))) return 'Revisa los hallazgos incompatibles';
        }
        return '';
    }
    const lab = Object.freeze({ medidas,hem,sed,metodos,unidadesCociente,filtrados,cotas,estadosLab,
        columnas:columnasLab,cabeceras:cabManual,validar:validarLab,fecha:fechaLab,hora:horaLab,numero,validoId });

    const medicacion = typeof module !== 'undefined' && module.exports && typeof require === 'function'
        ? require('./reumaMedicacionDatos.js') : root.HubTools?.medicacionDatos;
    const cribado = typeof module !== 'undefined' && module.exports && typeof require === 'function'
        ? require('./reumaCribado.js') : root.HubTools?.cribado;
    // Contrato provisional T3, compartido por captura, consulta y el libro de revisión.
    const detalleVisita = Object.freeze([
        "T3_LES_Fecha_Diagnostico",
        "T3_LES_Brotes_Previos",
        "T3_LES_Historia_Cutaneo",
        "T3_LES_Historia_Articular",
        "T3_LES_Historia_Renal",
        "T3_LES_Historia_Neurologico",
        "T3_LES_Historia_Hematologico",
        "T3_LES_Historia_Seroso",
        "T3_LES_Historia_Cardiopulmonar",
        "T3_LES_Historia_Vascular",
        "T3_LES_Historia_Ocular",
        "T3_LES_Historia_Otros",
        "T3_LES_Inicio_Brote_Actual",
        "T3_LES_Organo_Brote_Cutaneo",
        "T3_LES_Organo_Brote_Articular",
        "T3_LES_Organo_Brote_Renal",
        "T3_LES_Organo_Brote_Neurologico",
        "T3_LES_Organo_Brote_Hematologico",
        "T3_LES_Organo_Brote_Seroso",
        "T3_LES_Organo_Brote_Cardiopulmonar",
        "T3_LES_Organo_Brote_Vascular",
        "T3_LES_Organo_Brote_Ocular",
        "T3_LES_Organo_Brote_Otros",
        "T3_LES_Estado_Revision_Dano",
        "T3_LES_Fecha_Valoracion_Dano",
        "T3_SJ_Sintomas_Orales",
        "T3_SJ_Sintomas_Oculares",
        "T3_SJ_Schirmer_OD_Estado",
        "T3_SJ_Schirmer_OD_Fecha",
        "T3_SJ_Schirmer_OD_Metodo",
        "T3_SJ_Schirmer_OD_Resultado",
        "T3_SJ_Schirmer_OD_Unidad",
        "T3_SJ_Schirmer_OI_Estado",
        "T3_SJ_Schirmer_OI_Fecha",
        "T3_SJ_Schirmer_OI_Metodo",
        "T3_SJ_Schirmer_OI_Resultado",
        "T3_SJ_Schirmer_OI_Unidad",
        "T3_SJ_Tincion_OD_Estado",
        "T3_SJ_Tincion_OD_Fecha",
        "T3_SJ_Tincion_OD_Metodo",
        "T3_SJ_Tincion_OD_Resultado",
        "T3_SJ_Tincion_OD_Unidad",
        "T3_SJ_Tincion_OI_Estado",
        "T3_SJ_Tincion_OI_Fecha",
        "T3_SJ_Tincion_OI_Metodo",
        "T3_SJ_Tincion_OI_Resultado",
        "T3_SJ_Tincion_OI_Unidad",
        "T3_LES_Brote_Intervalo",
        "T3_LES_Numero_Brotes_Intervalo",
        "T3_LES_Fecha_Ultimo_Brote",
        "T3_LES_Fin_Ultimo_Brote",
        "T3_LES_Atencion_Intervalo",
        "T3_LES_Evolucion_Intervalo",
        "T3_LES_Evolucion_Cutaneo",
        "T3_LES_Evolucion_Articular",
        "T3_LES_Evolucion_Renal",
        "T3_LES_Evolucion_Neurologico",
        "T3_LES_Evolucion_Hematologico",
        "T3_LES_Evolucion_Seroso",
        "T3_LES_Evolucion_Cardiopulmonar",
        "T3_LES_Evolucion_Vascular",
        "T3_LES_Evolucion_Ocular",
        "T3_LES_Evolucion_Otros",
        "T3_SJ_Cambios_Orales",
        "T3_SJ_Cambios_Oculares",
        "T3_SJ_Cambios_Sistemicos",
        "T3_SJ_Actuacion",
        "T3_SJ_Cuidados_Orales",
        "T3_SJ_Cuidados_Oculares",
        "T3_SJ_Coordinacion_Oftalmologia",
        "T3_SJ_Coordinacion_Salud_Oral"
]);
    const tratamiento = medicacion && Object.freeze({
        version: medicacion.version, cabeceras: Object.freeze([...cabManual, ...medicacion.cabeceras, ...cribado.columnas, ...medicacion.cabecerasFinalidad, ...detalleVisita])
    });
    if (tratamiento && new Set(tratamiento.cabeceras).size !== tratamiento.cabeceras.length)
        throw Error('Cabeceras duplicadas en tratamiento');
    const claves = new Set(campos.map(c => c.clave));
    if (claves.size !== campos.length) throw Error('Claves de visita duplicadas');
    const capacidades = Object.freeze({ lineasPorGrupo: 3, muestrasIdentificadas: false, eventosPorFarmaco: false });
    function inspeccionar(X, libro) {
        const declarada = libro.Custprops?.ReumaPerfil;
        const salida = tratamiento?.cabeceras || cabManual;
        const incompat = 'Formato de Reuma no reconocido. Comprueba la versión y las cabeceras del libro.';
        if (declarada != null && ![version, revision, manual, tratamiento?.version].includes(declarada)) return { error: incompat };
        const estados = {};
        for (const hoja of hojas) {
            const ws = libro.Sheets[hoja];
            if (!ws?.['!ref']) continue;
            const rango = X.utils.decode_range(ws['!ref']);
            if (rango.s.c || rango.s.r || rango.e.c >= salida.length) return { error: incompat };
            const nombres = [];
            for (let c = 0; c <= rango.e.c; c++) {
                const celda = ws[X.utils.encode_cell({ r: 0, c })];
                if (!celda?.v || celda.f) return { error: incompat };
                nombres.push(celda.v);
            }
            const ampliada = nombres.length === columnaSituacion.columna;
            const conMedicacion = tratamiento && (nombres.length === salida.length || nombres.length === 1119 || nombres.length === 1118 || nombres.length === 1109);
            if (nombres.length > columnaSituacion.columna && nombres.length !== cabManual.length && !conMedicacion)
                return { error: incompat };
            const exacta = nombres.every((v, i) => v === salida[i]);
            if (new Set(nombres).size !== nombres.length || !nombres.includes('ID_Paciente') ||
                (!exacta && nombres.length >= 497)) return { error: incompat };
            estados[hoja] = conMedicacion ? tratamiento.version : nombres.length === cabManual.length ? manual
                : ampliada ? revision : exacta && nombres.length === cabeceras.length ? version : 'consulta';
        }
        const disponibles = Object.keys(estados);
        if (tratamiento && disponibles.some(h => estados[h] === tratamiento.version)) {
            if (!hojas.every(h => estados[h] === tratamiento.version) ||
                (declarada != null && declarada !== tratamiento.version)) return { error: incompat };
            return { version: tratamiento.version, estados };
        }
        const completo = hojas.every(h => estados[h] === version);
        const ampliado = hojas.every(h => estados[h] === revision);
        const extendido = hojas.every(h => estados[h] === manual);
        const detectada = extendido ? manual : ampliado ? revision : completo ? version : 'consulta';
        if ((!extendido && disponibles.some(h => estados[h] === manual)) || !disponibles.length || (declarada != null && declarada !== detectada) ||
            (!ampliado && disponibles.some(h => estados[h] === revision))) return { error: incompat };
        return { version: detectada, estados };
    }
    function leer(fila) {
        if (fila.length !== campos.length) throw Error('Ancho de fila incompatible');
        return Object.fromEntries(campos.map((c, i) => [c.clave, fila[i]]));
    }
    function escribir(registro) {
        if (Object.keys(registro).some(k => !claves.has(k))) throw Error('Dato sin destino en este perfil');
        return campos.map(c => registro[c.clave] ?? '');
    }
    // El libro solo describe la lectura. El destino de la visita es siempre el perfil completo.
    function bloqueo(hoja, datos, fila) {
        if (!hojas.includes(hoja)) return 'No se ha copiado la fila. Revisa el diagnóstico principal.';
        if (datos.situacionDiagnostica && !situaciones.includes(datos.situacionDiagnostica))
            return 'No se ha copiado la fila. Revisa la situación diagnóstica.';
        if (Object.entries(datos).some(([k, v]) => /Entries$/.test(k) && Array.isArray(v) && v.length > capacidades.lineasPorGrupo))
            return 'No se ha copiado la fila. La exportación actual admite hasta tres líneas por grupo de tratamiento. La visita sigue abierta.';
        const pendiente = validarLab(datos.analiticaManual,datos);
        if (pendiente) return 'No se ha copiado la fila. ' + pendiente;
        if (datos.muestras?.length || datos.eventosTratamiento?.length || datos.observacionesEstructuradas?.length)
            return 'No se ha copiado la fila. La exportación no admite muestras, observaciones o eventos individuales.';
        if (typeof fila !== 'string' || /[\r\n]/.test(fila) || fila.split('\t').length !== campos.length)
            return 'No se ha copiado la fila. El número de celdas o filas no coincide con el formato de salida.';
        return '';
    }
    // Único punto de ampliación tras la validación de la proyección V2.
    function proyectarVisita(hoja, datos, fila) {
        const error = bloqueo(hoja, datos, fila);
        if (error) return { error };
        const inicial = fila + '\t' + (datos.situacionDiagnostica || '');
        const celdas = columnasLab.map(k => datos.analiticaManual[k] ?? '');
        if (celdas.some(v => /[\t\r\n]/.test(String(v)))) return { error: 'Resultado no tabular' };
        if (Object.hasOwn(datos, 'medicacion')) {
            if (!medicacion) return { error: 'No se ha cargado el perfil de tratamiento. Recarga la visita.' };
            const salida = medicacion.proyectar(datos.medicacion);
            if (salida.error) return { error: 'No se ha copiado la fila. ' + salida.error };
            celdas.push(...salida.celdas);
            const detalle = datos.cribado || {};
            try { cribado.valores(detalle); } catch (e) { return {error:e.message}; }
            celdas.push(...cribado.columnas.map(k => detalle[k] || ''));
            const propios = datos.detalleReuma || {};
            if (Object.keys(propios).some(k => !detalleVisita.includes(k)))
                return {error:'El detalle de la visita no coincide con la plantilla de revisión.'};
            const valores = detalleVisita.map(k => propios[k] ?? '');
            if (valores.some(v => /[\t\r\n]/.test(String(v)))) return { error:'Resultado no tabular' };
            celdas.push(...salida.celdasFinalidad, ...valores);
        }
        return { fila: [inicial,...celdas].join('\t') };
    }
    const perfil = Object.freeze({ version, hojas, campos, cabeceras, capacidades, inspeccionar, leer, escribir, bloqueo,
        revision, situaciones, columnaSituacion, manual, lab, tratamiento, proyectarVisita });
    if (typeof module !== 'undefined' && module.exports) module.exports = perfil;
    else (root.HubTools ||= {}).reumaProfile = perfil;
})(globalThis);
