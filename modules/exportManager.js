// Módulo Export Manager - Para exportación de datos
// Este archivo contendrá la lógica para exportar datos en diferentes formatos
// ACTUALIZACIÓN: Patrón clásico (sin import/export) + eliminación de duplicado mostrarNotificacion

/**
 * Funciones helper para expandir datos del homúnculus en columnas individuales
 */
function expandirArticulaciones(array) {
    const ARTICULATIONS = [
        'hombro-derecho', 'hombro-izquierdo', 'codo-derecho', 'codo-izquierdo',
        'muneca-derecha', 'muneca-izquierda', 'rodilla-derecha', 'rodilla-izquierda',
        'mcf1-derecha', 'mcf2-derecha', 'mcf3-derecha', 'mcf4-derecha', 'mcf5-derecha',
        'mcf1-izquierda', 'mcf2-izquierda', 'mcf3-izquierda', 'mcf4-izquierda', 'mcf5-izquierda',
        'ifp1-derecha', 'ifp2-derecha', 'ifp3-derecha', 'ifp4-derecha', 'ifp5-derecha',
        'ifp1-izquierda', 'ifp2-izquierda', 'ifp3-izquierda', 'ifp4-izquierda', 'ifp5-izquierda'
    ];
    return ARTICULATIONS.map(art => (array || []).includes(art) ? 'SI' : 'NO');
}

function expandirDactilitis(array) {
    const DACTILITIS = [
        'dactilitis-dedo1-mano-derecha', 'dactilitis-dedo2-mano-derecha', 'dactilitis-dedo3-mano-derecha',
        'dactilitis-dedo4-mano-derecha', 'dactilitis-dedo5-mano-derecha',
        'dactilitis-dedo1-mano-izquierda', 'dactilitis-dedo2-mano-izquierda', 'dactilitis-dedo3-mano-izquierda',
        'dactilitis-dedo4-mano-izquierda', 'dactilitis-dedo5-mano-izquierda',
        'dactilitis-dedo1-pie-derecho', 'dactilitis-dedo2-pie-derecho', 'dactilitis-dedo3-pie-derecho',
        'dactilitis-dedo4-pie-derecho', 'dactilitis-dedo5-pie-derecho',
        'dactilitis-dedo1-pie-izquierdo', 'dactilitis-dedo2-pie-izquierdo', 'dactilitis-dedo3-pie-izquierdo',
        'dactilitis-dedo4-pie-izquierdo', 'dactilitis-dedo5-pie-izquierdo'
    ];
    return DACTILITIS.map(dedo => (array || []).includes(dedo) ? 'SI' : 'NO');
}

const LEGACY_BASE_COLUMN_COUNT = 220;
const HISTORICAL_EXPORT_COLUMN_COUNT = 321;
// Issue #919 (tramo 2 buscador común): 36 columnas de pauta al final
// Issue #942: + 1 columna MDA_Criterios_Cumplidos al final (220 + 277 + 36 + 1 = 534).
// Issue #1062 (tramo 2c): + 45 columnas de captura al final (220 + 277 + 36 + 1 + 45 = 579).
// Issue #1034: + 1 columna Codigo_CIE10 al final (579 + 1 = 580).
// Issue #1074/#1075: + Fecha_Nacimiento + 11 de BASFI al final (580 + 12 = 592).
// Issue #1064: + Colesterol_Total + Trigliceridos al final (592 + 2 = 594).
// Issue #1069: + 24 columnas de vía e inducción al final (594 + 24 = 618).
// Issue #1063 (Sil 07-12): + Codigo_Consulta al final (618 + 1 = 619).
// Issue #1146 (Sil 12-12): + 27 columnas de vía/pauta de los previos al final
// (619 + 27 = 646).
const FINAL_V2_EXPORT_COLUMN_COUNT = 646;

const LEGACY_EXTENSION_HEADERS_221_321 = [
    'Trat_Sistemico_2', 'Trat_Sistemico_Dosis_2', 'Trat_Sistemico_3', 'Trat_Sistemico_Dosis_3',
    'Trat_FAME_2', 'Trat_FAME_Dosis_2', 'Trat_FAME_3', 'Trat_FAME_Dosis_3',
    'Trat_Biologico_2', 'Trat_Biologico_Dosis_2', 'Trat_Biologico_3', 'Trat_Biologico_Dosis_3',
    'Cambio_Sistemico_Farmaco_2', 'Cambio_Sistemico_Dosis_2', 'Cambio_Sistemico_Farmaco_3', 'Cambio_Sistemico_Dosis_3',
    'Cambio_FAME_Farmaco_2', 'Cambio_FAME_Dosis_2', 'Cambio_FAME_Farmaco_3', 'Cambio_FAME_Dosis_3',
    'Cambio_Biologico_Farmaco_2', 'Cambio_Biologico_Dosis_2', 'Cambio_Biologico_Farmaco_3', 'Cambio_Biologico_Dosis_3',
    'Previo_Sistemico_1', 'Previo_Sistemico_Dosis_1', 'Previo_Sistemico_2', 'Previo_Sistemico_Dosis_2', 'Previo_Sistemico_3', 'Previo_Sistemico_Dosis_3',
    'Previo_FAME_1', 'Previo_FAME_Dosis_1', 'Previo_FAME_2', 'Previo_FAME_Dosis_2', 'Previo_FAME_3', 'Previo_FAME_Dosis_3',
    'Previo_Biologico_1', 'Previo_Biologico_Dosis_1', 'Previo_Biologico_2', 'Previo_Biologico_Dosis_2', 'Previo_Biologico_3', 'Previo_Biologico_Dosis_3',
    'Psoriasis_Sistemico_1', 'Psoriasis_Sistemico_Dosis_1', 'Psoriasis_Sistemico_2', 'Psoriasis_Sistemico_Dosis_2', 'Psoriasis_Sistemico_3', 'Psoriasis_Sistemico_Dosis_3',
    'ANA', 'NAD28', 'NAT28', 'DAS28_CRP_Result', 'DAS28_ESR_Result', 'CDAI_Result', 'SDAI_Result', 'EVA_Medico',
    'ACR_Articulaciones', 'ACR_Serologia', 'ACR_Reactantes', 'ACR_Duracion', 'ACR_Total', 'ACR_Resultado_Texto',
    'Rigidez_Matutina_AR', 'Nodulos_Reumatoideos', 'Nodulos_Localizacion', 'Erosiones_Radiologicas', 'Erosiones_Descripcion',
    'ExtraAR_Pulmonar_NIU', 'ExtraAR_Pulmonar_NINE', 'ExtraAR_Nodulos_Pulmonares', 'ExtraAR_Derrame_Pleural',
    'ExtraAR_Epiescleritis', 'ExtraAR_Escleritis', 'ExtraAR_Queratitis', 'ExtraAR_Vasculitis', 'ExtraAR_Anemia', 'ExtraAR_Felty',
    'ExtraAR_Neuropatia', 'ExtraAR_Compresion_Medular', 'ExtraAR_Pericarditis', 'ExtraAR_Amiloidosis',
    'Sjogren_Ocular', 'Sjogren_Oral',
    'MDHAQ_A', 'MDHAQ_B', 'MDHAQ_C', 'MDHAQ_D', 'MDHAQ_E', 'MDHAQ_F', 'MDHAQ_G', 'MDHAQ_H', 'MDHAQ_I', 'MDHAQ_J',
    'RAPID3_Categoria',
    'Maniobras_Sacroiliacas', 'Comentarios_Sacroiliacas', 'ASAS_Lumbalgia_3m', 'ASAS_Criterios_Cumplidos', 'ASAS_Resultado',
    'CASPAR_Puntuacion', 'CASPAR_Resultado'
];

const COMMON_V2_HEADERS = [
    'Fecha_Diagnostico',
    'Estado_Prebiologico_Final',
    'Fecha_Validacion_Prebiologico',
    'Profesional_Validador',
    'Decision_Clinica_Manual',
    'Hemograma_Solicitado',
    'Hemograma_Fecha_Solicitud',
    'Hemograma_Recibido',
    'Hemograma_Fecha_Recepcion',
    'Hemograma_Correcto',
    'Hemograma_Observaciones',
    'Bioquimica_Solicitada',
    'Bioquimica_Fecha_Solicitud',
    'Bioquimica_Recibida',
    'Bioquimica_Fecha_Recepcion',
    'Bioquimica_Correcta',
    'Bioquimica_Observaciones',
    'Serologias_Solicitadas',
    'Serologias_Fecha_Solicitud',
    'Serologias_Recibidas',
    'Serologias_Fecha_Recepcion',
    'Serologias_Correctas',
    'Serologias_Observaciones',
    'IGRA_Mantoux_Solicitado',
    'IGRA_Mantoux_Tipo',
    'IGRA_Mantoux_Fecha_Solicitud',
    'IGRA_Mantoux_Recibido',
    'IGRA_Mantoux_Fecha_Recepcion',
    'IGRA_Mantoux_Resultado',
    'IGRA_Mantoux_Observaciones',
    'Rx_Torax_Solicitada',
    'Rx_Torax_Fecha_Solicitud',
    'Rx_Torax_Recibida',
    'Rx_Torax_Fecha_Recepcion',
    'Rx_Torax_Correcta',
    'Rx_Torax_Observaciones',
    'Vacunacion_Revisada',
    'Vacunacion_OK',
    'Medicina_Preventiva_Requiere_Derivacion',
    'Medicina_Preventiva_Derivada',
    'Medicina_Preventiva_Fecha_Derivacion',
    'Vacunas_Pendientes',
    'Vacunacion_Observaciones',
    'Observaciones_Prebiologico'
];

const LES_V2_HEADERS = [
    'SLEDAI', 'SLEDAI_2K', 'SLICC_SDI', 'Dosis_Prednisona', 'Brote_Actual', 'Tipo_Brote',
    'Actividad_Global_Medico', 'Actividad_Global_Paciente',
    'LES_Cutaneo', 'LES_Articular', 'LES_Renal', 'LES_Neurologico', 'LES_Hematologico',
    'LES_Seroso', 'LES_Cardiopulmonar', 'LES_Vascular', 'LES_Ocular', 'LES_Otros',
    'LES_Manifestaciones_Descripcion',
    'ANA_LES', 'Anti_DNA', 'Anti_Sm', 'Anti_Ro', 'Anti_La',
    'C3', 'C4', 'Proteinuria_LES', 'Sedimento_Urinario_LES', 'Creatinina_LES',
    'PCR_LES', 'VSG_LES', 'Hemograma_Alteraciones_LES', 'Otros_Hallazgos_Analitica_LES',
    'EVA_Dolor_LES', 'EVA_Fatiga_LES', 'EVA_Global_LES', 'Calidad_Vida_Comentario_LES',
    'sledaiSeizure', 'sledaiPsychosis', 'sledaiOrganicBrainSyndrome',
    'sledaiVisualDisturbance', 'sledaiCranialNerveDisorder', 'sledaiLupusHeadache',
    'sledaiCVA', 'sledaiVasculitis', 'sledaiArthritis', 'sledaiMyositis',
    'sledaiUrinaryCasts', 'sledaiHematuria', 'sledaiProteinuria', 'sledaiPyuria',
    'sledaiRash', 'sledaiAlopecia', 'sledaiMucosalUlcers', 'sledaiPleurisy',
    'sledaiPericarditis', 'sledaiLowComplement', 'sledaiIncreasedDNABinding',
    'sledaiFever', 'sledaiThrombocytopenia', 'sledaiLeukopenia',
    'sliccOcular', 'sliccNeuropsychiatric', 'sliccRenal', 'sliccPulmonary',
    'sliccCardiovascular', 'sliccPeripheralVascular', 'sliccGastrointestinal',
    'sliccMusculoskeletal', 'sliccSkin', 'sliccEndocrineDiabetes',
    'sliccGonadal', 'sliccMalignancy'
];

const SJOGREN_V2_HEADERS = [
    'ESSPRI_Sequedad', 'ESSPRI_Fatiga', 'ESSPRI_Dolor', 'ESSPRI_Result',
    'ESSDAI_Result',
    'EVA_Sequedad_Oral', 'EVA_Sequedad_Ocular', 'EVA_Fatiga_Sjogren', 'EVA_Dolor_Sjogren', 'EVA_Global_Sjogren',
    'Sjogren_Ocular_Man', 'Sjogren_Oral_Man', 'Sjogren_Glandular', 'Sjogren_Articular_Man', 'Sjogren_Cutaneo',
    'Sjogren_Pulmonar', 'Sjogren_Renal', 'Sjogren_Neurologico', 'Sjogren_Hematologico', 'Sjogren_Linfoma_Riesgo',
    'Sjogren_Manifestaciones_Descripcion',
    'ANA_Sjogren', 'FR_Sjogren', 'Anti_Ro_Sjogren', 'Anti_La_Sjogren',
    'C3_Sjogren', 'C4_Sjogren',
    'Crioglobulinas', 'Proteinograma',
    'Biopsia_Glandula_Salival', 'Test_Schirmer', 'Tincion_Ocular', 'Flujo_Salival', 'Ecografia_Glandular',
    'PCR_Sjogren', 'VSG_Sjogren', 'Otros_Hallazgos_Analitica_Sjogren',
    'Trat_Sintomatico_Sequedad', 'Trat_Sintomatico_Sequedad_Dosis',
    'Trat_Inmunomodulador', 'Trat_Inmunomodulador_Dosis',
    'essdaiConstitutional', 'essdaiLymphadenopathy', 'essdaiGlandular',
    'essdaiArticular', 'essdaiCutaneous', 'essdaiPulmonary', 'essdaiRenal',
    'essdaiMuscular', 'essdaiPeripheralNervousSystem', 'essdaiCentralNervousSystem',
    'essdaiHematological', 'essdaiBiological'
];

const APS_DAPSA_V2_HEADERS = [
    'DAPSA_Result',
    'DAPSA_NAD68',
    'DAPSA_NAT66',
    'DAPSA_EVA_Dolor_Paciente',
    'DAPSA_EVA_Global_Paciente',
    'DAPSA_PCR'
];

// Cabeceras de pauta (issue #919, tramo 2 buscador común): 36 columnas al
// final de la fila. Para cada grupo y hueco 1..3: código de pauta del
// catálogo común y texto libre de «Otra pauta». Ausente = vacío (no consta);
// nada se infiere del fármaco ni de la dosis.
const PAUTA_V2_HEADER_GROUPS = [
    'Trat_Sistemico', 'Trat_FAME', 'Trat_Biologico',
    'Cambio_Sistemico', 'Cambio_FAME', 'Cambio_Biologico'
];
const PAUTA_V2_HEADERS = [];
PAUTA_V2_HEADER_GROUPS.forEach(group => {
    [1, 2, 3].forEach(slot => {
        PAUTA_V2_HEADERS.push(group + '_Pauta_' + slot, group + '_Pauta_Otro_' + slot);
    });
});

// Issue #942: recuento exportado (0-7) con veredicto definitivo; 'NA' si la
// patología no es APs (como el bloque DAPSA).
const MDA_RESEARCH_V2_HEADERS = ['MDA_Criterios_Cumplidos'];

// Issue #1062 (tramo 2c, Sil 04-12): lo que los formularios de Primera visita y
// Seguimiento ya recogen y no llegaba al Excel. Van al final, sin mover las 534.
const CAPTURA_2C_HEADERS = [
    'ASAS_Criterio_Inicio_Antes_40', 'ASAS_Criterio_Comienzo_Insidioso', 'ASAS_Criterio_Mejoria_Ejercicio',
    'ASAS_Criterio_No_Mejoria_Reposo', 'ASAS_Criterio_Dolor_Nocturno',
    'CASPAR_Psoriasis_Actual', 'CASPAR_Historia_Personal_Psoriasis', 'CASPAR_Historia_Familiar_Psoriasis',
    'CASPAR_Dactilitis', 'CASPAR_Distrofia_Ungueal', 'CASPAR_FR_Negativo', 'CASPAR_Formacion_Osea_Yuxtaarticular',
    'HAQ_Ayuda_Vestirse', 'HAQ_Ayuda_Levantarse', 'HAQ_Ayuda_Comer', 'HAQ_Ayuda_Caminar',
    'HAQ_Ayuda_Higiene', 'HAQ_Ayuda_Alcanzar', 'HAQ_Ayuda_Prension', 'HAQ_Ayuda_Actividades',
    'Psoriasis_Topico_1', 'Psoriasis_Topico_Dosis_1', 'Psoriasis_Topico_2', 'Psoriasis_Topico_Dosis_2',
    'Psoriasis_Topico_3', 'Psoriasis_Topico_Dosis_3',
    'Psoriasis_Fototerapia_1', 'Psoriasis_Fototerapia_Dosis_1', 'Psoriasis_Fototerapia_2', 'Psoriasis_Fototerapia_Dosis_2',
    'Psoriasis_Fototerapia_3', 'Psoriasis_Fototerapia_Dosis_3',
    'PCR_Unidad', 'Flexion_Cervical', 'Apofisalgia', 'Hallazgos_Piel_Ojos', 'Otras_Exploraciones',
    'Dolor_Periferico_Descripcion', 'DAPSA_Categoria', 'Estado_Prebiologico_Analitica',
    'Estado_Prebiologico_Medicina_Preventiva', 'Comorbilidad_Hidradenitis', 'Comorbilidad_Esteatosis',
    'Sin_Cambios_Manifestaciones', 'Sin_Cambios_Comorbilidades'
];

// Issue #1034 (Sil 05-12): CIE-10-ES del diagnóstico principal, uno fijo por
// diagnóstico; va la última (579 + 1 = 580).
const CODIGO_CIE10_HEADERS = ['Codigo_CIE10'];

const EDAD_BASFI_HEADERS = ['Fecha_Nacimiento', 'BASFI_P1', 'BASFI_P2', 'BASFI_P3', 'BASFI_P4', 'BASFI_P5', 'BASFI_P6', 'BASFI_P7', 'BASFI_P8', 'BASFI_P9', 'BASFI_P10', 'BASFI_Result'];

// Issue #1064 (Sil 05-12): colesterol total y trigliceridos de la analitica,
// al final (592 + 2 = 594).
const LIPIDOS_HEADERS = ['Colesterol_Total', 'Trigliceridos'];

// Issue #1069 (Sil 06-12): 24 columnas al final (594 + 24 = 618). La vía de
// cada tratamiento del plan y del cambio (18: `<Grupo>_Via_1..3`, en el mismo
// orden y huecos que la pauta) y la inducción de los biológicos (6:
// `Trat_Biologico_Induccion_1..3` y `Cambio_Biologico_Induccion_1..3`).
// Ausente = vacío (no consta); nada se infiere del fármaco ni de la dosis.
const VIA_INDUCCION_V2_HEADER_GROUPS = PAUTA_V2_HEADER_GROUPS;
const VIA_INDUCCION_V2_HEADERS = [];
VIA_INDUCCION_V2_HEADER_GROUPS.forEach(group => {
    [1, 2, 3].forEach(slot => {
        VIA_INDUCCION_V2_HEADERS.push(group + '_Via_' + slot);
    });
});
['Trat_Biologico', 'Cambio_Biologico'].forEach(group => {
    [1, 2, 3].forEach(slot => {
        VIA_INDUCCION_V2_HEADERS.push(group + '_Induccion_' + slot);
    });
});

// Issue #1063 (Sil 07-12): código de la consulta monográfica del centro (solo
// cuando el diagnóstico es EspA/APs; vacío o NA en el resto).
const CODIGO_CONSULTA_HEADERS = ['Codigo_Consulta'];

// Issue #1146 (Sil 12-12): 27 columnas al final (619 + 27 = 646). La vía y la
// pauta (con «Otra pauta») de cada tratamiento previo, por grupo en el orden
// Sistemico/FAME/Biologico y hueco 1..3. Las 18 columnas Previo_* antiguas no
// se mueven. Ausente = vacío (no consta); nada se infiere.
const PREVIO_VIA_PAUTA_HEADER_GROUPS = ['Previo_Sistemico', 'Previo_FAME', 'Previo_Biologico'];
const PREVIO_VIA_PAUTA_HEADERS = [];
PREVIO_VIA_PAUTA_HEADER_GROUPS.forEach(group => {
    [1, 2, 3].forEach(slot => {
        PREVIO_VIA_PAUTA_HEADERS.push(group + '_Via_' + slot, group + '_Pauta_' + slot, group + '_Pauta_Otro_' + slot);
    });
});

// Cabeceras añadidas a las 220 columnas construidas inline por los generadores legacy.
const FINAL_V2_EXPORT_HEADERS = [
    ...LEGACY_EXTENSION_HEADERS_221_321,
    ...COMMON_V2_HEADERS,
    ...LES_V2_HEADERS,
    ...SJOGREN_V2_HEADERS,
    ...APS_DAPSA_V2_HEADERS,
    ...PAUTA_V2_HEADERS,
    ...MDA_RESEARCH_V2_HEADERS,
    ...CAPTURA_2C_HEADERS,
    ...CODIGO_CIE10_HEADERS,
    ...EDAD_BASFI_HEADERS,
    ...LIPIDOS_HEADERS,
    ...VIA_INDUCCION_V2_HEADERS,
    ...CODIGO_CONSULTA_HEADERS,
    ...PREVIO_VIA_PAUTA_HEADERS
];

const EXTRA_EXPORT_HEADERS = FINAL_V2_EXPORT_HEADERS;

function normalizarEstadoExport(value, fallback = 'ND') {
    if (value === true) return 'SI';
    if (value === false) return 'NO';
    if (value === undefined || value === null) return fallback;
    const normalized = String(value).trim().toUpperCase();
    if (!normalized) return fallback;
    if (normalized === 'SI' || normalized === 'NO' || normalized === 'ND' || normalized === 'NA') return normalized;
    if (normalized === 'NO-ANALIZADO' || normalized === 'NO ANALIZADO') return 'ND';
    return normalized;
}

function normalizePathologyExport(pathology, datos) {
    const raw = pathology || datos?.diagnosticoPrimario || '';
    return String(raw)
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
}

function getExportValue(datos, keys, fallback = '') {
    const source = datos || {};
    const keyList = Array.isArray(keys) ? keys : [keys];
    for (const key of keyList) {
        const value = source[key];
        if (value !== undefined && value !== null && String(value).trim() !== '') {
            return value;
        }
    }
    return fallback;
}

function getExportState(datos, keys, fallback = 'ND') {
    return normalizarEstadoExport(getExportValue(datos, keys, fallback), fallback);
}

function getTreatmentEntriesExport(entries, fallbackFarmaco, fallbackDosis) {
    const output = Array.isArray(entries) ? entries.slice() : [];
    const fallbackDrug = (fallbackFarmaco || '').toString().trim();
    if (output.length === 0 && fallbackDrug && fallbackDrug.toLowerCase() !== 'no') {
        output.push({ farmaco: fallbackDrug, dosis: (fallbackDosis || '').toString().trim() });
    }
    return output;
}

function getTreatmentSlotExport(entries, index) {
    const item = Array.isArray(entries) ? entries[index] : null;
    return item || { farmaco: '', dosis: '' };
}

function buildLegacyExtensionColumns(datos, pathology) {
    const planSistemicos = getTreatmentEntriesExport(datos.planSistemicosEntries, datos.sistemicoSelect, datos.sistemicoDose);
    const planFames = getTreatmentEntriesExport(datos.planFamesEntries, datos.fameSelect, datos.fameDose);
    const planBiologicos = getTreatmentEntriesExport(datos.planBiologicosEntries, datos.biologicoSelect, datos.biologicoDose);

    const cambioSistemicos = getTreatmentEntriesExport(
        datos.cambioSistemicosEntries,
        datos.tratamientoData?.cambio?.sistemicos?.farmaco,
        datos.tratamientoData?.cambio?.sistemicos?.dosis
    );
    const cambioFames = getTreatmentEntriesExport(
        datos.cambioFamesEntries,
        datos.tratamientoData?.cambio?.fames?.farmaco,
        datos.tratamientoData?.cambio?.fames?.dosis
    );
    const cambioBiologicos = getTreatmentEntriesExport(
        datos.cambioBiologicosEntries,
        datos.tratamientoData?.cambio?.biologicos?.farmaco,
        datos.tratamientoData?.cambio?.biologicos?.dosis
    );

    const previoSistemicos = getTreatmentEntriesExport(datos.previoSistemicosEntries);
    const previoFames = getTreatmentEntriesExport(datos.previoFamesEntries);
    const previoBiologicos = getTreatmentEntriesExport(datos.previoBiologicosEntries);
    const psoriasisSistemicos = getTreatmentEntriesExport(datos.psoriasisSistemicosEntries);

    const extra = [];

    [planSistemicos, planFames, planBiologicos].forEach(group => {
        [1, 2].forEach(slot => {
            const item = getTreatmentSlotExport(group, slot);
            extra.push(item.farmaco || '', item.dosis || '');
        });
    });

    [cambioSistemicos, cambioFames, cambioBiologicos].forEach(group => {
        [1, 2].forEach(slot => {
            const item = getTreatmentSlotExport(group, slot);
            extra.push(item.farmaco || '', item.dosis || '');
        });
    });

    [previoSistemicos, previoFames, previoBiologicos].forEach(group => {
        [0, 1, 2].forEach(slot => {
            const item = getTreatmentSlotExport(group, slot);
            extra.push(item.farmaco || '', item.dosis || '');
        });
    });

    [0, 1, 2].forEach(slot => {
        const item = getTreatmentSlotExport(psoriasisSistemicos, slot);
        extra.push(item.farmaco || '', item.dosis || '');
    });

    const extraArticularAR = datos.extraArticularAR || {};
    const mdhaq = datos.mdhaqData || {};

    const extraAR = exportarBloqueChips(extraArticularAR, [
        'pulmonar-niu', 'pulmonar-nine', 'nodulos-pulmonares', 'derrame-pleural',
        'epiescleritis', 'escleritis', 'queratitis', 'vasculitis', 'anemia', 'felty',
        'neuropatia', 'mielopatia-cervical', 'compresion-medular', 'pericarditis', 'amiloidosis'
    ], (datos.ninguna || {}).extraArticularAR);

    const asasCaspar = [
        datos.maniobrasSacroiliacas || '',
        datos.comentariosSacroiliacas || '',
        normalizarEstadoExport(datos.asasLumbalgia3Meses, 'ND'),
        datos.asasCriteriosCumplidos || '',
        datos.asasResultado || '',
        datos.casparPuntuacion || '',
        datos.casparResultado || ''
    ];

    // «Incompleto» es un estado de pantalla, no una categoría.
    const rapid3Categoria = datos.rapid3Categoria === 'Incompleto' ? '' : (datos.rapid3Categoria || '');
    // CDAI/SDAI: la pantalla añade la categoría; al Excel va solo el número, como los demás índices (#1160).
    const soloIndice = (valor) => (/^\s*\d+(?:[.,]\d+)?/.exec(String(valor ?? '')) || [''])[0].trim().replace(',', '.');
    let arValues;
    if (pathology === 'ar') {
        arValues = [
            normalizarEstadoExport(datos.ana),
            datos.das28NAD || '',
            datos.das28NAT || '',
            datos.das28CrpResult || '',
            datos.das28EsrResult || '',
            soloIndice(datos.cdaiResult),
            soloIndice(datos.sdaiResult),
            datos.evaMedico || '',
            datos.acrArticulaciones || '',
            datos.acrSerologia || '',
            datos.acrReactantes || '',
            datos.acrDuracion || '',
            datos.acrTotalResult || '',
            datos.acrResultadoTexto || '',
            datos.rigidezMatutinaAR || '',
            normalizarEstadoExport(datos.nodulosReumatoideos, 'ND'),
            datos.nodulosLocalizacionTexto || '',
            normalizarEstadoExport(datos.erosionesRadiologicas, 'ND'),
            datos.erosionesDescripcionTexto || '',
            extraAR['pulmonar-niu'],
            extraAR['pulmonar-nine'],
            extraAR['nodulos-pulmonares'],
            extraAR['derrame-pleural'],
            extraAR['epiescleritis'],
            extraAR['escleritis'],
            extraAR['queratitis'],
            extraAR['vasculitis'],
            extraAR['anemia'],
            extraAR['felty'],
            extraAR['neuropatia'],
            extraAR['mielopatia-cervical'] !== '' ? extraAR['mielopatia-cervical'] : extraAR['compresion-medular'],
            extraAR['pericarditis'],
            extraAR['amiloidosis'],
            normalizarEstadoExport(datos.sequedadOcular, 'ND'),
            normalizarEstadoExport(datos.sequedadOral, 'ND'),
            mdhaq.mdhaqA || '', mdhaq.mdhaqB || '', mdhaq.mdhaqC || '', mdhaq.mdhaqD || '', mdhaq.mdhaqE || '',
            mdhaq.mdhaqF || '', mdhaq.mdhaqG || '', mdhaq.mdhaqH || '', mdhaq.mdhaqI || '', mdhaq.mdhaqJ || '',
            rapid3Categoria,
            ...asasCaspar
        ];
    } else if (pathology === 'espa' || pathology === 'aps') {
        // ASAS/CASPAR (315-321) tambien aplican a las espondiloartritis; el
        // resto del bloque historico AR (269-314) sigue siendo 'NA'.
        // Las 10 preguntas MDHAQ y la categoría de RAPID3 (304-314) sí aplican a APs (#1160).
        const rapid3Aps = [...'ABCDEFGHIJ'].map((letra) => mdhaq[`mdhaq${letra}`] || '').concat(rapid3Categoria);
        arValues = [...Array(35).fill('NA'), ...(pathology === 'aps' ? rapid3Aps : Array(11).fill('NA')), ...asasCaspar];
    } else {
        arValues = Array(53).fill('NA');
        // REU-05: el estado de cabecera se guarda en ANA (269). El título
        // y patrón de LES (385) o Sjögren (460) no lo sustituyen ni lo infieren.
        if (pathology === 'les' || pathology === 'sjogren') {
            arValues[0] = normalizarEstadoExport(getExportValue(datos, ['ana', 'ANA'], 'ND'), 'ND');
        }
    }

    extra.push(...arValues);
    return extra;
}

// Los seis grupos de líneas del plan y del cambio, en el orden de
// PAUTA_V2_HEADER_GROUPS: pauta (#919) y vía/inducción (#1069) comparten
// grupos y huecos (0..2).
function getPautaViaTreatmentGroups(datos) {
    const planSistemicos = getTreatmentEntriesExport(datos.planSistemicosEntries, datos.sistemicoSelect, datos.sistemicoDose);
    const planFames = getTreatmentEntriesExport(datos.planFamesEntries, datos.fameSelect, datos.fameDose);
    const planBiologicos = getTreatmentEntriesExport(datos.planBiologicosEntries, datos.biologicoSelect, datos.biologicoDose);

    const cambioSistemicos = getTreatmentEntriesExport(
        datos.cambioSistemicosEntries,
        datos.tratamientoData?.cambio?.sistemicos?.farmaco,
        datos.tratamientoData?.cambio?.sistemicos?.dosis
    );
    const cambioFames = getTreatmentEntriesExport(
        datos.cambioFamesEntries,
        datos.tratamientoData?.cambio?.fames?.farmaco,
        datos.tratamientoData?.cambio?.fames?.dosis
    );
    const cambioBiologicos = getTreatmentEntriesExport(
        datos.cambioBiologicosEntries,
        datos.tratamientoData?.cambio?.biologicos?.farmaco,
        datos.tratamientoData?.cambio?.biologicos?.dosis
    );

    return [planSistemicos, planFames, planBiologicos, cambioSistemicos, cambioFames, cambioBiologicos];
}

// Columnas de pauta (issue #919): mismos grupos y huecos que el bloque
// histórico extendido (plan y cambio, huecos 0..2). El código se exporta
// siempre; el texto libre solo cuando la pauta es OTRO. Hueco vacío = '', ''.
function buildPautaV2Columns(datos) {
    const columns = [];
    getPautaViaTreatmentGroups(datos).forEach(group => {
        [0, 1, 2].forEach(slot => {
            const item = getTreatmentSlotExport(group, slot);
            columns.push(item.pauta || '');
            columns.push(item.pauta === 'OTRO' ? (item.pautaOtro || '') : '');
        });
    });
    return columns;
}

// Columnas de vía e inducción (issue #1069): la vía de cada grupo y hueco,
// detrás las tres de inducción de los biológicos del plan y las tres del
// cambio. Lo que no consta queda vacío; la inducción nunca se pone «NO».
function buildViaInduccionV2Columns(datos) {
    const groups = getPautaViaTreatmentGroups(datos);
    const columns = [];
    groups.forEach(group => {
        [0, 1, 2].forEach(slot => {
            const item = getTreatmentSlotExport(group, slot);
            columns.push(item.via || '');
        });
    });
    [groups[2], groups[5]].forEach(group => {
        [0, 1, 2].forEach(slot => {
            const item = getTreatmentSlotExport(group, slot);
            columns.push(item.induccion || '');
        });
    });
    return columns;
}

// Los tres grupos de tratamientos previos en el orden de las cabeceras
// (Sistemico, FAME, Biologico), con sus huecos 0..2 (issue #1146).
function getPrevioViaPautaTreatmentGroups(datos) {
    return [
        getTreatmentEntriesExport(datos.previoSistemicosEntries),
        getTreatmentEntriesExport(datos.previoFamesEntries),
        getTreatmentEntriesExport(datos.previoBiologicosEntries)
    ];
}

// Columnas de vía y pauta de los previos (issue #1146): por grupo y hueco, la
// vía tal cual y la pauta con la misma regla que buildPautaV2Columns (el texto
// libre solo cuando es OTRO). Lo que no consta queda vacío; nada se infiere.
function buildPrevioViaPautaColumns(datos) {
    const columns = [];
    getPrevioViaPautaTreatmentGroups(datos).forEach(group => {
        [0, 1, 2].forEach(slot => {
            const item = getTreatmentSlotExport(group, slot);
            columns.push(item.via || '');
            columns.push(item.pauta || '');
            columns.push(item.pauta === 'OTRO' ? (item.pautaOtro || '') : '');
        });
    });
    return columns;
}

function buildCommonV2Columns(datos) {
    return [
        getExportValue(datos, ['fechaDiagnostico', 'Fecha_Diagnostico'], 'ND'),
        getExportState(datos, ['estadoPrebiologicoFinal', 'Estado_Prebiologico_Final'], 'ND'),
        getExportValue(datos, ['fechaValidacionPrebiologico', 'Fecha_Validacion_Prebiologico'], 'ND'),
        getExportValue(datos, ['profesionalValidador', 'Profesional_Validador'], ''),
        getExportState(datos, ['decisionClinicaManual', 'Decision_Clinica_Manual'], 'ND'),
        getExportState(datos, ['hemogramaSolicitado', 'Hemograma_Solicitado'], 'ND'),
        getExportValue(datos, ['hemogramaFechaSolicitud', 'Hemograma_Fecha_Solicitud'], 'ND'),
        getExportState(datos, ['hemogramaRecibido', 'Hemograma_Recibido'], 'ND'),
        getExportValue(datos, ['hemogramaFechaRecepcion', 'Hemograma_Fecha_Recepcion'], 'ND'),
        getExportState(datos, ['hemogramaCorrecto', 'Hemograma_Correcto'], 'ND'),
        getExportValue(datos, ['hemogramaObservaciones', 'Hemograma_Observaciones'], ''),
        getExportState(datos, ['bioquimicaSolicitada', 'Bioquimica_Solicitada'], 'ND'),
        getExportValue(datos, ['bioquimicaFechaSolicitud', 'Bioquimica_Fecha_Solicitud'], 'ND'),
        getExportState(datos, ['bioquimicaRecibida', 'Bioquimica_Recibida'], 'ND'),
        getExportValue(datos, ['bioquimicaFechaRecepcion', 'Bioquimica_Fecha_Recepcion'], 'ND'),
        getExportState(datos, ['bioquimicaCorrecta', 'Bioquimica_Correcta'], 'ND'),
        getExportValue(datos, ['bioquimicaObservaciones', 'Bioquimica_Observaciones'], ''),
        getExportState(datos, ['serologiasSolicitadas', 'Serologias_Solicitadas'], 'ND'),
        getExportValue(datos, ['serologiasFechaSolicitud', 'Serologias_Fecha_Solicitud'], 'ND'),
        getExportState(datos, ['serologiasRecibidas', 'Serologias_Recibidas'], 'ND'),
        getExportValue(datos, ['serologiasFechaRecepcion', 'Serologias_Fecha_Recepcion'], 'ND'),
        getExportState(datos, ['serologiasCorrectas', 'Serologias_Correctas'], 'ND'),
        getExportValue(datos, ['serologiasObservaciones', 'Serologias_Observaciones'], ''),
        getExportState(datos, ['igraMantouxSolicitado', 'IGRA_Mantoux_Solicitado'], 'ND'),
        getExportValue(datos, ['igraMantouxTipo', 'IGRA_Mantoux_Tipo'], 'ND'),
        getExportValue(datos, ['igraMantouxFechaSolicitud', 'IGRA_Mantoux_Fecha_Solicitud'], 'ND'),
        getExportState(datos, ['igraMantouxRecibido', 'IGRA_Mantoux_Recibido'], 'ND'),
        getExportValue(datos, ['igraMantouxFechaRecepcion', 'IGRA_Mantoux_Fecha_Recepcion'], 'ND'),
        getExportValue(datos, ['igraMantouxResultado', 'IGRA_Mantoux_Resultado'], 'ND'),
        getExportValue(datos, ['igraMantouxObservaciones', 'IGRA_Mantoux_Observaciones'], ''),
        getExportState(datos, ['rxToraxSolicitada', 'Rx_Torax_Solicitada'], 'ND'),
        getExportValue(datos, ['rxToraxFechaSolicitud', 'Rx_Torax_Fecha_Solicitud'], 'ND'),
        getExportState(datos, ['rxToraxRecibida', 'Rx_Torax_Recibida'], 'ND'),
        getExportValue(datos, ['rxToraxFechaRecepcion', 'Rx_Torax_Fecha_Recepcion'], 'ND'),
        getExportState(datos, ['rxToraxCorrecta', 'Rx_Torax_Correcta'], 'ND'),
        getExportValue(datos, ['rxToraxObservaciones', 'Rx_Torax_Observaciones'], ''),
        getExportState(datos, ['vacunacionRevisada', 'Vacunacion_Revisada'], 'ND'),
        getExportState(datos, ['vacunacionOk', 'vacunacionOK', 'Vacunacion_OK'], 'ND'),
        getExportState(datos, ['medicinaPreventivaRequiereDerivacion', 'Medicina_Preventiva_Requiere_Derivacion'], 'ND'),
        getExportState(datos, ['medicinaPreventivaDerivada', 'Medicina_Preventiva_Derivada'], 'ND'),
        getExportValue(datos, ['medicinaPreventivaFechaDerivacion', 'Medicina_Preventiva_Fecha_Derivacion'], 'ND'),
        getExportValue(datos, ['vacunasPendientes', 'Vacunas_Pendientes'], ''),
        getExportValue(datos, ['vacunacionObservaciones', 'Vacunacion_Observaciones'], ''),
        getExportValue(datos, ['observacionesPrebiologico', 'Observaciones_Prebiologico'], '')
    ];
}

function estadoSledai(datos, id) {
    const valor = datos?.[id];
    if (valor === true || valor === 'SI') return 'SI';
    if (valor === 'NO' || datos?.ninguna?.sledai === 'SI') return 'NO';
    return 'ND';
}

function indiceExportable(datos, campo, claves, texto = false) {
    const valor = getExportValue(datos, claves, '');
    const scores = typeof HubTools !== 'undefined' && HubTools.scores;
    if (!scores?.revisarIndiceRegistrado) return '';
    return texto ? scores.textoIndiceRegistrado(datos, campo, valor)
        : scores.revisarIndiceRegistrado(datos, campo, valor).valor;
}

function buildLESV2Columns(datos, pathology) {
    if (pathology !== 'les') {
        return Array(LES_V2_HEADERS.length).fill('NA');
    }

    return [
        // #1062 (Sil 04-12): SLEDAI antiguo sin control; el dato real va en SLEDAI_2K.
        '',
        getExportValue(datos, ['sledai2kResult', 'SLEDAI_2K', 'SLEDAI_2K_Result'], ''),
        indiceExportable(datos, 'sliccSdi', ['sliccAcrSdi', 'SLICC_SDI', 'SLICC_ACR_SDI']),
        getExportValue(datos, ['dosisPrednisona', 'Dosis_Prednisona', 'Dosis_Prednisona_Mg_Dia'], ''),
        getExportValue(datos, ['broteActual', 'Brote_Actual'], 'ND'),
        HubTools.normalizer?.broteActivo?.(getExportValue(datos, ['broteActual', 'Brote_Actual']))
            ? getExportValue(datos, ['tipoBrote', 'Tipo_Brote'], 'ND') : 'ND',
        getExportValue(datos, ['actividadGlobalMedico', 'Actividad_Global_Medico'], ''),
        getExportValue(datos, ['actividadGlobalPaciente', 'Actividad_Global_Paciente'], ''),
        getExportState(datos, ['lesCutaneo', 'LES_Cutaneo'], 'ND'),
        getExportState(datos, ['lesArticular', 'LES_Articular'], 'ND'),
        getExportState(datos, ['lesRenal', 'LES_Renal'], 'ND'),
        getExportState(datos, ['lesNeurologico', 'LES_Neurologico'], 'ND'),
        getExportState(datos, ['lesHematologico', 'LES_Hematologico'], 'ND'),
        getExportState(datos, ['lesSeroso', 'LES_Seroso'], 'ND'),
        getExportState(datos, ['lesCardiopulmonar', 'LES_Cardiopulmonar'], 'ND'),
        getExportState(datos, ['lesVascular', 'LES_Vascular'], 'ND'),
        getExportState(datos, ['lesOcular', 'LES_Ocular'], 'ND'),
        getExportState(datos, ['lesOtros', 'LES_Otros'], 'ND'),
        getExportValue(datos, ['lesManifestacionesDescripcion', 'LES_Manifestaciones_Descripcion'], ''),
        getExportValue(datos, ['anaLes', 'ANA_LES'], ''),
        getExportValue(datos, ['antiDnaLes', 'Anti_DNA'], ''),
        getExportValue(datos, ['antiSmLes', 'Anti_Sm'], ''),
        getExportValue(datos, ['antiRoLes', 'Anti_Ro'], ''),
        getExportValue(datos, ['antiLaLes', 'Anti_La'], ''),
        getExportValue(datos, ['complementoC3', 'C3'], ''),
        getExportValue(datos, ['complementoC4', 'C4'], ''),
        getExportValue(datos, ['proteinuriaLes', 'Proteinuria_LES'], ''),
        getExportValue(datos, ['sedimentoUrinarioLes', 'Sedimento_Urinario_LES'], ''),
        getExportValue(datos, ['creatininaLes', 'Creatinina_LES'], ''),
        getExportValue(datos, ['pcrLes', 'PCR_LES'], ''),
        getExportValue(datos, ['vsgLes', 'VSG_LES'], ''),
        getExportValue(datos, ['hemogramaAlteracionesLes', 'Hemograma_Alteraciones_LES'], ''),
        getExportValue(datos, ['otrosHallazgosAnaliticaLes', 'Otros_Hallazgos_Analitica_LES'], ''),
        getExportValue(datos, ['evaDolorLes', 'EVA_Dolor_LES'], ''),
        getExportValue(datos, ['evaFatigaLes', 'EVA_Fatiga_LES'], ''),
        getExportValue(datos, ['evaGlobalLes', 'EVA_Global_LES'], ''),
        getExportValue(datos, ['calidadVidaComentarioLes', 'Calidad_Vida_Comentario_LES'], ''),
        estadoSledai(datos, 'sledaiSeizure'),
        estadoSledai(datos, 'sledaiPsychosis'),
        estadoSledai(datos, 'sledaiOrganicBrainSyndrome'),
        estadoSledai(datos, 'sledaiVisualDisturbance'),
        estadoSledai(datos, 'sledaiCranialNerveDisorder'),
        estadoSledai(datos, 'sledaiLupusHeadache'),
        estadoSledai(datos, 'sledaiCVA'),
        estadoSledai(datos, 'sledaiVasculitis'),
        estadoSledai(datos, 'sledaiArthritis'),
        estadoSledai(datos, 'sledaiMyositis'),
        estadoSledai(datos, 'sledaiUrinaryCasts'),
        estadoSledai(datos, 'sledaiHematuria'),
        estadoSledai(datos, 'sledaiProteinuria'),
        estadoSledai(datos, 'sledaiPyuria'),
        estadoSledai(datos, 'sledaiRash'),
        estadoSledai(datos, 'sledaiAlopecia'),
        estadoSledai(datos, 'sledaiMucosalUlcers'),
        estadoSledai(datos, 'sledaiPleurisy'),
        estadoSledai(datos, 'sledaiPericarditis'),
        estadoSledai(datos, 'sledaiLowComplement'),
        estadoSledai(datos, 'sledaiIncreasedDNABinding'),
        estadoSledai(datos, 'sledaiFever'),
        estadoSledai(datos, 'sledaiThrombocytopenia'),
        estadoSledai(datos, 'sledaiLeukopenia'),
        getExportValue(datos, ['sliccOcular'], 'ND'),
        getExportValue(datos, ['sliccNeuropsychiatric'], 'ND'),
        getExportValue(datos, ['sliccRenal'], 'ND'),
        getExportValue(datos, ['sliccPulmonary'], 'ND'),
        getExportValue(datos, ['sliccCardiovascular'], 'ND'),
        getExportValue(datos, ['sliccPeripheralVascular'], 'ND'),
        getExportValue(datos, ['sliccGastrointestinal'], 'ND'),
        getExportValue(datos, ['sliccMusculoskeletal'], 'ND'),
        getExportValue(datos, ['sliccSkin'], 'ND'),
        getExportValue(datos, ['sliccEndocrineDiabetes'], 'ND'),
        getExportValue(datos, ['sliccGonadal'], 'ND'),
        getExportValue(datos, ['sliccMalignancy'], 'ND')
    ];
}

function buildSjogrenV2Columns(datos, pathology) {
    if (pathology !== 'sjogren') {
        return Array(SJOGREN_V2_HEADERS.length).fill('NA');
    }

    return [
        getExportValue(datos, ['esspriSequedad', 'ESSPRI_Sequedad'], ''),
        getExportValue(datos, ['esspriFatiga', 'ESSPRI_Fatiga'], ''),
        getExportValue(datos, ['esspriDolor', 'ESSPRI_Dolor'], ''),
        getExportValue(datos, ['esspriResult', 'ESSPRI_Result'], ''),
        indiceExportable(datos, 'essdaiResult', ['essdaiResult', 'ESSDAI_Result']),
        getExportValue(datos, ['evaSequedadOral', 'EVA_Sequedad_Oral'], ''),
        getExportValue(datos, ['evaSequedadOcular', 'EVA_Sequedad_Ocular'], ''),
        getExportValue(datos, ['evaFatigaSjogren', 'EVA_Fatiga_Sjogren'], ''),
        getExportValue(datos, ['evaDolorSjogren', 'EVA_Dolor_Sjogren'], ''),
        getExportValue(datos, ['evaGlobalSjogren', 'EVA_Global_Sjogren'], ''),
        getExportState(datos, ['sjogrenOcular', 'Sjogren_Ocular_Man'], 'ND'),
        getExportState(datos, ['sjogrenOral', 'Sjogren_Oral_Man'], 'ND'),
        getExportState(datos, ['sjogrenGlandular', 'Sjogren_Glandular'], 'ND'),
        getExportState(datos, ['sjogrenArticular', 'Sjogren_Articular_Man'], 'ND'),
        getExportState(datos, ['sjogrenCutaneo', 'Sjogren_Cutaneo'], 'ND'),
        getExportState(datos, ['sjogrenPulmonar', 'Sjogren_Pulmonar'], 'ND'),
        getExportState(datos, ['sjogrenRenal', 'Sjogren_Renal'], 'ND'),
        getExportState(datos, ['sjogrenNeurologico', 'Sjogren_Neurologico'], 'ND'),
        getExportState(datos, ['sjogrenHematologico', 'Sjogren_Hematologico'], 'ND'),
        getExportState(datos, ['sjogrenLinfomaRiesgo', 'Sjogren_Linfoma_Riesgo'], 'ND'),
        getExportValue(datos, ['sjogrenManifestacionesDescripcion', 'Sjogren_Manifestaciones_Descripcion'], ''),
        getExportValue(datos, ['anaSjogren', 'ANA_Sjogren'], ''),
        getExportValue(datos, ['frSjogren', 'FR_Sjogren'], ''),
        getExportValue(datos, ['antiRoSjogren', 'Anti_Ro_Sjogren'], ''),
        getExportValue(datos, ['antiLaSjogren', 'Anti_La_Sjogren'], ''),
        getExportValue(datos, ['complementoC3Sjogren', 'C3_Sjogren'], ''),
        getExportValue(datos, ['complementoC4Sjogren', 'C4_Sjogren'], ''),
        getExportValue(datos, ['crioglobulinasSjogren', 'Crioglobulinas'], ''),
        getExportValue(datos, ['proteinogramaSjogren', 'Proteinograma'], ''),
        getExportValue(datos, ['biopsiaGlandulaSalival', 'Biopsia_Glandula_Salival'], ''),
        getExportValue(datos, ['testSchirmer', 'Test_Schirmer'], ''),
        getExportValue(datos, ['tincionOcular', 'Tincion_Ocular'], ''),
        getExportValue(datos, ['flujoSalival', 'Flujo_Salival'], ''),
        getExportValue(datos, ['ecografiaGlandular', 'Ecografia_Glandular'], ''),
        getExportValue(datos, ['pcrSjogren', 'PCR_Sjogren'], ''),
        getExportValue(datos, ['vsgSjogren', 'VSG_Sjogren'], ''),
        getExportValue(datos, ['otrosHallazgosAnaliticaSjogren', 'Otros_Hallazgos_Analitica_Sjogren'], ''),
        getExportValue(datos, ['tratSintomaticoSequedad', 'Trat_Sintomatico_Sequedad'], ''),
        getExportValue(datos, ['tratSintomaticoSequedadDosis', 'Trat_Sintomatico_Sequedad_Dosis'], ''),
        getExportValue(datos, ['tratInmunomodulador', 'Trat_Inmunomodulador'], ''),
        getExportValue(datos, ['tratInmunomoduladorDosis', 'Trat_Inmunomodulador_Dosis'], ''),
        getExportValue(datos, ['essdaiConstitutional'], 'ND'),
        getExportValue(datos, ['essdaiLymphadenopathy'], 'ND'),
        getExportValue(datos, ['essdaiGlandular'], 'ND'),
        getExportValue(datos, ['essdaiArticular'], 'ND'),
        getExportValue(datos, ['essdaiCutaneous'], 'ND'),
        getExportValue(datos, ['essdaiPulmonary'], 'ND'),
        getExportValue(datos, ['essdaiRenal'], 'ND'),
        getExportValue(datos, ['essdaiMuscular'], 'ND'),
        getExportValue(datos, ['essdaiPeripheralNervousSystem'], 'ND'),
        getExportValue(datos, ['essdaiCentralNervousSystem'], 'ND'),
        getExportValue(datos, ['essdaiHematological'], 'ND'),
        getExportValue(datos, ['essdaiBiological'], 'ND')
    ];
}

function buildAPSDAPSAV2Columns(datos, pathology) {
    if (pathology !== 'aps') {
        return Array(APS_DAPSA_V2_HEADERS.length).fill('NA');
    }

    return [
        getExportValue(datos, ['dapsaResult', 'DAPSA_Result', 'DAPSA'], ''),
        getExportValue(datos, ['dapsaNAD68', 'DAPSA_NAD68'], ''),
        getExportValue(datos, ['dapsaNAT66', 'DAPSA_NAT66'], ''),
        getExportValue(datos, ['dapsaEvaDolorPaciente', 'DAPSA_EVA_Dolor_Paciente'], ''),
        getExportValue(datos, ['dapsaEvaGlobalPaciente', 'DAPSA_EVA_Global_Paciente'], ''),
        getExportValue(datos, ['dapsaPCR', 'DAPSA_PCR'], '')
    ];
}

function validateV2BlockLengths(commonV2, lesV2, sjogrenV2, apsDapsaV2) {
    if (commonV2.length !== COMMON_V2_HEADERS.length) {
        console.warn('Export v2 invalido: bloque comun esperaba ' + COMMON_V2_HEADERS.length + ' columnas y genero ' + commonV2.length);
    }
    if (lesV2.length !== LES_V2_HEADERS.length) {
        console.warn('Export v2 invalido: bloque LES esperaba ' + LES_V2_HEADERS.length + ' columnas y genero ' + lesV2.length);
    }
    if (sjogrenV2.length !== SJOGREN_V2_HEADERS.length) {
        console.warn('Export v2 invalido: bloque Sjogren esperaba ' + SJOGREN_V2_HEADERS.length + ' columnas y genero ' + sjogrenV2.length);
    }
    if (apsDapsaV2.length !== APS_DAPSA_V2_HEADERS.length) {
        console.warn('Export v2 invalido: bloque APs DAPSA esperaba ' + APS_DAPSA_V2_HEADERS.length + ' columnas y genero ' + apsDapsaV2.length);
    }
}

// Issue #942: columna 193 MDA_Cumple para el export. 'SI' alcanzado, 'NO' no
// alcanzado, vacío en cualquier otro caso (pendiente, sin calcular, veredicto
// desconocido): ausente ≠ NO. Datos antiguos sin veredicto conservan el
// booleano mdaCumple (#520): true -> 'SI', cualquier otro valor vacío (nunca
// se infiere un NO).
function getMdaCumpleExport(datos) {
    const veredicto = datos && datos.mdaVeredicto;
    if (veredicto === 'alcanzado') return 'SI';
    if (veredicto === 'no_alcanzado') return 'NO';
    if (veredicto === undefined || veredicto === null) {
        return datos && datos.mdaCumple === true ? 'SI' : '';
    }
    return '';
}

// Issue #942: recuento de criterios cumplidos (0-7) solo con veredicto
// definitivo y valor exactamente entero 0-7; nunca se inventa un recuento.
function getMdaCriteriosCumplidosExport(datos) {
    const veredicto = datos && datos.mdaVeredicto;
    if (veredicto !== 'alcanzado' && veredicto !== 'no_alcanzado') return '';
    const texto = String(datos.mdaCriteriosCumplidos ?? '').trim();
    return /^[0-7]$/.test(texto) ? texto : '';
}

// Nota clínica TXT del MDA (decisión de Sil, 14-11; ausente ≠ NO). Solo un
// veredicto definitivo escribe la línea, con recuento solo si es entero 0-7;
// pendiente, sin calcular o texto desconocido no escriben línea. Datos
// antiguos sin veredicto: solo un «sí» explícito (mdaCumple o MDA_Cumple 'SI').
function getMdaNotaLinea(datos) {
    const veredicto = datos && datos.mdaVeredicto;
    if (veredicto === 'alcanzado' || veredicto === 'no_alcanzado') {
        const texto = veredicto === 'alcanzado' ? 'MDA: alcanzado' : 'MDA: no alcanzado';
        const recuento = getMdaCriteriosCumplidosExport(datos);
        return recuento !== '' ? `${texto} (${recuento}/7 criterios)` : texto;
    }
    if (veredicto === undefined || veredicto === null) {
        const legacyBool = datos && datos.mdaCumple === true;
        const legacyTexto = datos && String(datos.MDA_Cumple ?? '').trim().toUpperCase() === 'SI';
        return legacyBool || legacyTexto ? 'MDA: alcanzado' : '';
    }
    return '';
}

// Issue #942: columna 534. Como el bloque DAPSA, 'NA' cuando la patología no
// es APs (el MDA no aplica), no un vacío ambiguo.
function buildMdaResearchV2Columns(datos, pathology) {
    if (pathology !== 'aps') return ['NA'];
    return [getMdaCriteriosCumplidosExport(datos)];
}

// Issue #1062 (tramo 2c): 45 columnas de captura al final. Ausente = '':
// nunca se inventa NO, ND ni 0. ASAS/CASPAR solo aplican a EspA y APs.
function buildCaptura2cColumns(datos, pathology) {
    const texto = (value) => (value === undefined || value === null ? '' : String(value).trim());
    const criteriosASAS = Array.isArray(datos.criteriosASAS) ? datos.criteriosASAS.map((v) => String(v).trim()) : [];
    const criteriosCASPAR = Array.isArray(datos.criteriosCASPAR) ? datos.criteriosCASPAR.map((v) => Number(v)) : [];
    const haqAyudas = Array.isArray(datos.haqAyudas) ? datos.haqAyudas.map((v) => String(v).trim()) : [];

    const aplicaEspaAps = pathology === 'espa' || pathology === 'aps';
    const criterio = (presente) => (aplicaEspaAps ? (presente ? 'SI' : '') : 'NA');

    const asas = ['1', '2', '3', '4', '5'].map((valor) => criterio(criteriosASAS.indexOf(valor) !== -1));
    const caspar = [1, 2, 3, 4, 5, 6, 7].map((posicion) => criterio(criteriosCASPAR.indexOf(posicion) !== -1));
    const haq = ['1', '2', '3', '4', '5', '6', '7', '8'].map((categoria) => (haqAyudas.indexOf(categoria) !== -1 ? 'SI' : ''));

    const slotsTratamiento = (entries) => [0, 1, 2].reduce((acc, slot) => {
        const item = getTreatmentSlotExport(entries, slot);
        acc.push(item.farmaco || '', item.dosis || '');
        return acc;
    }, []);
    const psoriasisTopicos = slotsTratamiento(getTreatmentEntriesExport(datos.psoriasisTopicosEntries));
    const psoriasisFototerapias = slotsTratamiento(getTreatmentEntriesExport(datos.psoriasisFototerapiasEntries));
    // «Incompleto» es el estado no evaluable que pinta la pantalla, no una
    // categoría DAPSA: se exporta vacío (ausente ≠ categoría).
    const categoriaDapsa = texto(datos.dapsaCategoria);

    const comorbilidad = exportarBloqueChips(
        datos.comorbilidad,
        ['hta', 'dm', 'dlp', 'ecv', 'gastritis', 'obesidad', 'osteoporosis', 'gota', 'hidradenitis', 'esteatosis'],
        datos.ninguna && datos.ninguna.comorbilidad
    );

    return [
        ...asas,
        ...caspar,
        ...haq,
        ...psoriasisTopicos,
        ...psoriasisFototerapias,
        texto(datos.pcrUnit),
        texto(datos.flexionCervical),
        texto(datos.apofisalgia),
        texto(datos.hallazgosPielOjos),
        texto(datos.otrasExploraciones),
        texto(datos.descripcionDolorPeriferico),
        pathology !== 'aps' ? 'NA' : (categoriaDapsa === 'Incompleto' ? '' : categoriaDapsa),
        texto(datos.estadoPrebiologicoAnalitica),
        texto(datos.estadoPrebiologicoMedicinaPreventiva),
        comorbilidad['hidradenitis'] || '',
        comorbilidad['esteatosis'] || '',
        texto(datos.sinCambiosManifestaciones),
        texto(datos.sinCambiosComorbilidades)
    ];
}

// Issue #1034 (Sil 05-12): CIE-10-ES del diagnóstico principal desde la tabla
// única de Farmacia. Sin tabla cargada, sin diagnóstico o sin fila → null;
// nunca se infiere un código.
function obtenerCodigoCie10Reuma(pathology) {
    const tabla = typeof window !== 'undefined' ? window.FarmaciaCodigosPatologia : null;
    if (!tabla || typeof tabla.buscar !== 'function') return null;
    const codigos = tabla.buscar(pathology);
    if (!codigos || !codigos.cie10) return null;
    return { cie10: codigos.cie10, cie10Texto: codigos.cie10Texto || '' };
}

function buildCodigoCie10Columns(pathology) {
    const codigos = obtenerCodigoCie10Reuma(pathology);
    return [codigos ? codigos.cie10 : ''];
}

// Issue #1063 (Sil 07-12): código de consulta monográfica al final. Mismo
// criterio que ASAS/CASPAR: solo EspA/APs; vacío = vacío (nunca NO), NA en el resto.
function buildCodigoConsultaColumns(datos, pathology) {
    const aplicaEspaAps = pathology === 'espa' || pathology === 'aps';
    if (!aplicaEspaAps) return ['NA'];
    return [String((datos && datos.codigoConsulta) || '').trim()];
}

// Issue #1074/#1075: fecha de nacimiento y BASFI al final. Para patologías
// que no son EspA el recolector deja los ítems vacíos: no se imputa nada.
function buildEdadBasfiColumns(datos) {
    const texto = (raw) => (raw === undefined || raw === null ? '' : String(raw));
    return [
        texto(datos?.fechaNacimiento),
        texto(datos?.basfiP1),
        texto(datos?.basfiP2),
        texto(datos?.basfiP3),
        texto(datos?.basfiP4),
        texto(datos?.basfiP5),
        texto(datos?.basfiP6),
        texto(datos?.basfiP7),
        texto(datos?.basfiP8),
        texto(datos?.basfiP9),
        texto(datos?.basfiP10),
        texto(datos?.basfiResult)
    ];
}

// Issue #1064: colesterol total y trigliceridos tal cual los escribe el
// formulario ('' si vacio). Ausente = vacio, nunca 0.
function buildLipidosColumns(datos) {
    const texto = (raw) => (raw === undefined || raw === null ? '' : String(raw));
    return [
        texto(datos?.colesterolTotal),
        texto(datos?.trigliceridos)
    ];
}

function buildExtendedColumns(datos, pathology) {
    const normalizedPathology = normalizePathologyExport(pathology, datos);
    const legacy = buildLegacyExtensionColumns(datos, normalizedPathology);
    const commonV2 = buildCommonV2Columns(datos);
    const lesV2 = buildLESV2Columns(datos, normalizedPathology);
    const sjogrenV2 = buildSjogrenV2Columns(datos, normalizedPathology);
    const apsDapsaV2 = buildAPSDAPSAV2Columns(datos, normalizedPathology);

    if (legacy.length !== LEGACY_EXTENSION_HEADERS_221_321.length) {
        console.warn('Export v2 invalido: bloque historico extendido esperaba ' + LEGACY_EXTENSION_HEADERS_221_321.length + ' columnas y genero ' + legacy.length);
    }
    validateV2BlockLengths(commonV2, lesV2, sjogrenV2, apsDapsaV2);

    const pautaV2 = buildPautaV2Columns(datos);
    if (pautaV2.length !== PAUTA_V2_HEADERS.length) {
        console.warn('Export v2 invalido: bloque pauta esperaba ' + PAUTA_V2_HEADERS.length + ' columnas y genero ' + pautaV2.length);
    }

    const mdaResearchV2 = buildMdaResearchV2Columns(datos, normalizedPathology);
    if (mdaResearchV2.length !== MDA_RESEARCH_V2_HEADERS.length) {
        console.warn('Export v2 invalido: bloque MDA investigacion esperaba ' + MDA_RESEARCH_V2_HEADERS.length + ' columnas y genero ' + mdaResearchV2.length);
    }

    const captura2c = buildCaptura2cColumns(datos, normalizedPathology);
    if (captura2c.length !== CAPTURA_2C_HEADERS.length) {
        console.warn('Export v2 invalido: bloque captura 2c esperaba ' + CAPTURA_2C_HEADERS.length + ' columnas y genero ' + captura2c.length);
    }

    // El código sale del diagnóstico registrado en el formulario, no de la
    // patología del generador: un valor desconocido no se codifica nunca.
    const codigoCie10 = buildCodigoCie10Columns(datos.diagnosticoPrimario || datos.Diagnostico_Primario || '');
    if (codigoCie10.length !== CODIGO_CIE10_HEADERS.length) {
        console.warn('Export v2 invalido: bloque CIE-10 esperaba ' + CODIGO_CIE10_HEADERS.length + ' columnas y genero ' + codigoCie10.length);
    }

    const edadBasfi = buildEdadBasfiColumns(datos);
    if (edadBasfi.length !== EDAD_BASFI_HEADERS.length) {
        console.warn('Export v2 invalido: bloque edad/BASFI esperaba ' + EDAD_BASFI_HEADERS.length + ' columnas y genero ' + edadBasfi.length);
    }

    const lipidos = buildLipidosColumns(datos);
    if (lipidos.length !== LIPIDOS_HEADERS.length) {
        console.warn('Export v2 invalido: bloque lipidos esperaba ' + LIPIDOS_HEADERS.length + ' columnas y genero ' + lipidos.length);
    }

    const viaInduccionV2 = buildViaInduccionV2Columns(datos);
    if (viaInduccionV2.length !== VIA_INDUCCION_V2_HEADERS.length) {
        console.warn('Export v2 invalido: bloque via/induccion esperaba ' + VIA_INDUCCION_V2_HEADERS.length + ' columnas y genero ' + viaInduccionV2.length);
    }

    const codigoConsulta = buildCodigoConsultaColumns(datos, normalizedPathology);
    if (codigoConsulta.length !== CODIGO_CONSULTA_HEADERS.length) {
        console.warn('Export v2 invalido: bloque codigo consulta esperaba ' + CODIGO_CONSULTA_HEADERS.length + ' columnas y genero ' + codigoConsulta.length);
    }

    const previoViaPauta = buildPrevioViaPautaColumns(datos);
    if (previoViaPauta.length !== PREVIO_VIA_PAUTA_HEADERS.length) {
        console.warn('Export v2 invalido: bloque via/pauta de previos esperaba ' + PREVIO_VIA_PAUTA_HEADERS.length + ' columnas y genero ' + previoViaPauta.length);
    }

    return [
        ...legacy,
        ...commonV2,
        ...lesV2,
        ...sjogrenV2,
        ...apsDapsaV2,
        ...pautaV2,
        ...mdaResearchV2,
        ...captura2c,
        ...codigoCie10,
        ...edadBasfi,
        ...lipidos,
        ...viaInduccionV2,
        ...codigoConsulta,
        ...previoViaPauta
    ];
}

function validateExportRowLength(row, pathology, tipoVisita) {
    if (row.length !== FINAL_V2_EXPORT_COLUMN_COUNT) {
        console.warn(
            'Export v2 invalido: se esperaban ' + FINAL_V2_EXPORT_COLUMN_COUNT +
            ' columnas y se generaron ' + row.length +
            ' (patologia=' + (pathology || 'ND') + ', tipoVisita=' + (tipoVisita || 'ND') + ')'
        );
    }
}

function finalizeExportRow(valores, datos, tipoVisita, pathology) {
    const row = Array.isArray(valores) ? valores.slice() : [];

    const extended = buildExtendedColumns(datos || {}, pathology);
    row.push(...extended);
    validateExportRowLength(row, pathology, tipoVisita);

    return row.join('	');
}

function setLegacyColumn(row, columnIndex, value) {
    row[columnIndex - 1] = value === undefined || value === null ? '' : value;
}

function exportarBloqueChips(obj, claves, ninguna) {
    const source = obj || {};
    const respondido = ninguna === 'SI' || claves.some((clave) => normalizarEstadoExport(source[clave], '') === 'SI');
    const salida = {};
    claves.forEach((clave) => {
        const valor = source[clave];
        // Clave ausente = casilla que no se ofreció (p. ej. Gota fuera de APs): queda vacía (ausente ≠ NO).
        if (!respondido || valor === undefined || valor === null || valor === '') {
            salida[clave] = '';
            return;
        }
        salida[clave] = normalizarEstadoExport(valor, '');
    });
    return salida;
}

function generarFilaCSV_Base(datos, tipoVisita, pathology) {
    const row = Array(LEGACY_BASE_COLUMN_COUNT).fill('');
    const patologia = pathology || 'ar';

    const extraArt = datos.extraArticular || datos.manifestacionesExtraarticulares || {};
    const comorb = datos.comorbilidad || {};
    const af = datos.antecedentesFamiliares || {};
    const tox = datos.toxicos || {};
    const ent = datos.entesitis || {};

    const ninguna = datos.ninguna || {};
    const psoriasis = exportarBloqueChips(datos.afectacionPsoriasis, ['cuero-cabelludo', 'ungueal', 'extensora', 'pliegues', 'palmoplantar'], ninguna.afectacionPsoriasis);
    const extraArticular = exportarBloqueChips(extraArt, ['digestiva', 'uveitis', 'psoriasis'], ninguna.extraArticular);
    const comorbilidad = exportarBloqueChips(comorb, ['hta', 'dm', 'dlp', 'ecv', 'gastritis', 'obesidad', 'osteoporosis', 'gota', 'hidradenitis', 'esteatosis'], ninguna.comorbilidad);
    const antecedentes = exportarBloqueChips(af, ['psoriasis', 'artritis', 'eii', 'uveitis'], ninguna.antecedentesFamiliares);
    const toxicos = exportarBloqueChips(tox, ['tabaco', 'alcohol', 'drogas'], ninguna.toxicos);
    const entesitis = exportarBloqueChips(ent, ['aquiles-der', 'fascia-der', 'epicondilo-lat-der', 'epicondilo-med-der', 'trocanter-der', 'aquiles-izq', 'fascia-izq', 'epicondilo-lat-izq', 'epicondilo-med-izq', 'trocanter-izq'], ninguna.entesitis);
    const lei = exportarBloqueChips(datos, ['leiEpicondiloLatIzq', 'leiEpicondiloLatDer', 'leiEpicondiloMedIzq', 'leiEpicondiloMedDer', 'leiAquilesIzq', 'leiAquilesDer'], ninguna.lei);

    setLegacyColumn(row, 1, datos.idPaciente || '');
    setLegacyColumn(row, 2, datos.nombrePaciente || '');
    setLegacyColumn(row, 3, datos.sexoPaciente || '');
    setLegacyColumn(row, 4, datos.fechaVisita || '');
    setLegacyColumn(row, 5, tipoVisita === 'primera' ? 'Primera Visita' : 'Seguimiento');
    setLegacyColumn(row, 6, datos.profesional || '');
    setLegacyColumn(row, 7, datos.diagnosticoPrimario || patologia);
    setLegacyColumn(row, 8, datos.diagnosticoSecundario || '');
    setLegacyColumn(row, 9, normalizarEstadoExport(datos.hlaB27));
    setLegacyColumn(row, 10, normalizarEstadoExport(datos.fr));
    setLegacyColumn(row, 11, normalizarEstadoExport(datos.apcc));

    setLegacyColumn(row, 12, datos.inicioSintomas || '');
    setLegacyColumn(row, 13, datos.inicioPsoriasis || '');
    setLegacyColumn(row, 14, datos.dolorAxial || '');
    setLegacyColumn(row, 15, datos.rigidezMatutina || '');
    setLegacyColumn(row, 16, datos.duracionRigidez || '');
    setLegacyColumn(row, 17, datos.irradiacionNalgas || '');
    setLegacyColumn(row, 18, datos.clinicaAxialPresente || '');

    const nadCols = expandirArticulaciones(datos.nad);
    const natCols = expandirArticulaciones(datos.nat);
    const dactCols = expandirDactilitis(datos.dactilitis);
    nadCols.forEach((v, i) => setLegacyColumn(row, 19 + i, v));
    natCols.forEach((v, i) => setLegacyColumn(row, 47 + i, v));
    dactCols.forEach((v, i) => setLegacyColumn(row, 75 + i, v));

    setLegacyColumn(row, 95, (datos.nad || []).length || 0);
    setLegacyColumn(row, 96, (datos.nat || []).length || 0);
    setLegacyColumn(row, 97, (datos.dactilitis || []).length || 0);

    setLegacyColumn(row, 98, datos.peso || '');
    setLegacyColumn(row, 99, datos.talla || '');
    setLegacyColumn(row, 100, datos.imc || '');
    setLegacyColumn(row, 101, datos.ta || '');

    setLegacyColumn(row, 102, datos.evaGlobal ?? '');
    setLegacyColumn(row, 103, datos.evaDolor ?? '');
    setLegacyColumn(row, 104, datos.evaFatiga ?? '');
    setLegacyColumn(row, 105, datos.rigidezMatutinaMin || '');
    setLegacyColumn(row, 106, normalizarEstadoExport(datos.dolorNocturno, '') === 'SI' ? 'SI' : '');

    setLegacyColumn(row, 107, psoriasis['cuero-cabelludo']);
    setLegacyColumn(row, 108, psoriasis['ungueal']);
    setLegacyColumn(row, 109, psoriasis['extensora']);
    setLegacyColumn(row, 110, psoriasis['pliegues']);
    setLegacyColumn(row, 111, psoriasis['palmoplantar']);

    setLegacyColumn(row, 112, extraArticular['digestiva']);
    setLegacyColumn(row, 113, extraArticular['uveitis']);
    setLegacyColumn(row, 114, extraArticular['psoriasis']);

    setLegacyColumn(row, 115, comorbilidad['hta']);
    setLegacyColumn(row, 116, comorbilidad['dm']);
    setLegacyColumn(row, 117, comorbilidad['dlp']);
    setLegacyColumn(row, 118, comorbilidad['ecv']);
    setLegacyColumn(row, 119, comorbilidad['gastritis']);
    setLegacyColumn(row, 120, comorbilidad['obesidad']);
    setLegacyColumn(row, 121, comorbilidad['osteoporosis']);
    setLegacyColumn(row, 122, comorbilidad['gota']);

    setLegacyColumn(row, 123, antecedentes['psoriasis']);
    setLegacyColumn(row, 124, antecedentes['artritis']);
    setLegacyColumn(row, 125, antecedentes['eii']);
    setLegacyColumn(row, 126, antecedentes['uveitis']);

    setLegacyColumn(row, 127, toxicos['tabaco']);
    setLegacyColumn(row, 128, tox['tabaco_desc'] || '');
    setLegacyColumn(row, 129, toxicos['alcohol']);
    setLegacyColumn(row, 130, tox['alcohol_desc'] || '');
    setLegacyColumn(row, 131, toxicos['drogas']);
    setLegacyColumn(row, 132, tox['drogas_desc'] || '');

    setLegacyColumn(row, 133, entesitis['aquiles-der']);
    setLegacyColumn(row, 134, entesitis['fascia-der']);
    setLegacyColumn(row, 135, entesitis['epicondilo-lat-der']);
    setLegacyColumn(row, 136, entesitis['epicondilo-med-der']);
    setLegacyColumn(row, 137, entesitis['trocanter-der']);
    setLegacyColumn(row, 138, entesitis['aquiles-izq']);
    setLegacyColumn(row, 139, entesitis['fascia-izq']);
    setLegacyColumn(row, 140, entesitis['epicondilo-lat-izq']);
    setLegacyColumn(row, 141, entesitis['epicondilo-med-izq']);
    setLegacyColumn(row, 142, entesitis['trocanter-izq']);
    setLegacyColumn(row, 143, datos.otrasEntesitis || '');

    setLegacyColumn(row, 144, datos.pcr ?? '');
    setLegacyColumn(row, 145, datos.vsg ?? '');
    setLegacyColumn(row, 146, datos.otrosHallazgosAnalitica || '');
    setLegacyColumn(row, 147, datos.hallazgosRadiografia || '');
    setLegacyColumn(row, 148, datos.hallazgosRMN || '');

    setLegacyColumn(row, 149, datos.basdaiP1 || '');
    setLegacyColumn(row, 150, datos.basdaiP2 || '');
    setLegacyColumn(row, 151, datos.basdaiP3 || '');
    setLegacyColumn(row, 152, datos.basdaiP4 || '');
    setLegacyColumn(row, 153, datos.basdaiP5 || '');
    setLegacyColumn(row, 154, datos.basdaiP6 || '');
    setLegacyColumn(row, 155, datos.basdaiResult || '');

    // #518: ASDAS solo es de EspA; 'NA' en AR y vacío en APs, LES y Sjögren.
    const esAR = patologia === 'ar';
    const asdas = (v) => (esAR ? 'NA' : patologia === 'espa' ? (v || '') : '');
    setLegacyColumn(row, 156, asdas(datos.asdasDolorEspalda));
    setLegacyColumn(row, 157, asdas(datos.asdasDuracionRigidez));
    setLegacyColumn(row, 158, asdas(datos.asdasEvaGlobal));
    setLegacyColumn(row, 159, asdas(datos.asdasCrpResult));
    setLegacyColumn(row, 160, asdas(datos.asdasEsrResult));

    setLegacyColumn(row, 161, datos.schober || '');
    setLegacyColumn(row, 162, datos.rotacionCervical || '');
    setLegacyColumn(row, 163, datos.distanciaOP || '');
    setLegacyColumn(row, 164, datos.distanciaTP || '');
    setLegacyColumn(row, 165, datos.expansionToracica || '');
    setLegacyColumn(row, 166, datos.distanciaIntermaleolar || '');

    setLegacyColumn(row, 167, datos.pasiScore || '');
    setLegacyColumn(row, 168, datos.bsaPercentage || '');
    setLegacyColumn(row, 169, datos.psoriasisDescripcion || '');

    setLegacyColumn(row, 170, datos.haqVestirse || '');
    setLegacyColumn(row, 171, datos.haqLevantarse || '');
    setLegacyColumn(row, 172, datos.haqComer || '');
    setLegacyColumn(row, 173, datos.haqCaminar || '');
    setLegacyColumn(row, 174, datos.haqHigiene || '');
    setLegacyColumn(row, 175, datos.haqAlcanzar || '');
    setLegacyColumn(row, 176, datos.haqAgarrar || '');
    setLegacyColumn(row, 177, datos.haqActividades || '');
    setLegacyColumn(row, 178, datos.haqTotal || '');

    if (patologia === 'aps') {
        setLegacyColumn(row, 179, lei.leiEpicondiloLatIzq);
        setLegacyColumn(row, 180, lei.leiEpicondiloLatDer);
        setLegacyColumn(row, 181, lei.leiEpicondiloMedIzq);
        setLegacyColumn(row, 182, lei.leiEpicondiloMedDer);
        setLegacyColumn(row, 183, lei.leiAquilesIzq);
        setLegacyColumn(row, 184, lei.leiAquilesDer);
        setLegacyColumn(row, 185, datos.leiScore || '');
    }

    // El MDA solo aplica a APs: en las demás, 186-193 vacías.
    const mda = (v) => (patologia === 'aps' ? (v ?? '') : '');
    setLegacyColumn(row, 186, mda(datos.mdaNAT));
    setLegacyColumn(row, 187, mda(datos.mdaNAD));
    setLegacyColumn(row, 188, mda(datos.mdaPASI));
    setLegacyColumn(row, 189, mda(datos.mdaDolor));
    setLegacyColumn(row, 190, mda(datos.mdaGlobal));
    setLegacyColumn(row, 191, mda(datos.mdaHAQ));
    setLegacyColumn(row, 192, mda(datos.mdaEntesitis));
    // #942: vacío (no consta), nunca 'NO'.
    setLegacyColumn(row, 193, mda(getMdaCumpleExport(datos)));

    setLegacyColumn(row, 194, datos.rapid3Funcion || '');
    setLegacyColumn(row, 195, datos.rapid3Dolor || '');
    setLegacyColumn(row, 196, datos.rapid3Global || '');
    setLegacyColumn(row, 197, datos.rapid3Total || datos.rapid3Score || '');

    const txS = getTreatmentSlotExport(getTreatmentEntriesExport(datos.planSistemicosEntries, datos.sistemicoSelect, datos.sistemicoDose), 0);
    const txF = getTreatmentSlotExport(getTreatmentEntriesExport(datos.planFamesEntries, datos.fameSelect, datos.fameDose), 0);
    const txB = getTreatmentSlotExport(getTreatmentEntriesExport(datos.planBiologicosEntries, datos.biologicoSelect, datos.biologicoDose), 0);

    const cambio = datos.tratamientoData?.cambio || {};
    const continuar = datos.tratamientoData?.continuar || {};
    const cambioS = cambio.sistemicos || {};
    const cambioF = cambio.fames || {};
    const cambioB = cambio.biologicos || {};

    setLegacyColumn(row, 198, datos.tratamientoActual || '');
    setLegacyColumn(row, 199, datos.fechaInicioTratamiento || '');
    setLegacyColumn(row, 200, tipoVisita === 'primera' ? (datos.decisionTerapeutica || '') : '');
    setLegacyColumn(row, 201, continuar.adherencia || '');
    setLegacyColumn(row, 202, continuar.ajusteTerapeutico || '');
    setLegacyColumn(row, 203, cambio.motivoCambio || '');
    setLegacyColumn(row, 204, datos.decisionTerapeutica === 'cambiar' ? (cambio.efectosAdversos ? 'SI' : 'NO') : '');
    setLegacyColumn(row, 205, cambio.descripcionEfectos || '');
    setLegacyColumn(row, 206, cambioS.farmaco || '');
    setLegacyColumn(row, 207, cambioS.dosis || '');
    setLegacyColumn(row, 208, cambioF.farmaco || '');
    setLegacyColumn(row, 209, cambioF.dosis || '');
    setLegacyColumn(row, 210, cambioB.farmaco || '');
    setLegacyColumn(row, 211, cambioB.dosis || '');
    setLegacyColumn(row, 212, tipoVisita === 'seguimiento' ? (datos.decisionTerapeutica || '') : '');
    setLegacyColumn(row, 213, txS.farmaco || '');
    setLegacyColumn(row, 214, txS.dosis || '');
    setLegacyColumn(row, 215, txF.farmaco || '');
    setLegacyColumn(row, 216, txF.dosis || '');
    setLegacyColumn(row, 217, txB.farmaco || '');
    setLegacyColumn(row, 218, txB.dosis || '');
    setLegacyColumn(row, 219, datos.fechaProximaRevision || '');
    setLegacyColumn(row, 220, datos.comentariosAdicionales || '');

    return row;
}

function generarFilaCSV_AR_PrimeraVisita(datos) {
    const d = { ...(datos || {}), diagnosticoPrimario: datos?.diagnosticoPrimario || 'ar' };
    return finalizeExportRow(generarFilaCSV_Base(d, 'primera', 'ar'), d, 'primera', 'ar');
}

function generarFilaCSV_AR_Seguimiento(datos) {
    const d = { ...(datos || {}), diagnosticoPrimario: datos?.diagnosticoPrimario || 'ar' };
    return finalizeExportRow(generarFilaCSV_Base(d, 'seguimiento', 'ar'), d, 'seguimiento', 'ar');
}

function generarFilaCSV_LES_PrimeraVisita(datos) {
    const d = { ...(datos || {}), diagnosticoPrimario: datos?.diagnosticoPrimario || 'les' };
    return finalizeExportRow(generarFilaCSV_Base(d, 'primera', 'les'), d, 'primera', 'les');
}

function generarFilaCSV_LES_Seguimiento(datos) {
    const d = { ...(datos || {}), diagnosticoPrimario: datos?.diagnosticoPrimario || 'les' };
    return finalizeExportRow(generarFilaCSV_Base(d, 'seguimiento', 'les'), d, 'seguimiento', 'les');
}

function generarFilaCSV_SJOGREN_PrimeraVisita(datos) {
    const d = { ...(datos || {}), diagnosticoPrimario: datos?.diagnosticoPrimario || 'sjogren' };
    return finalizeExportRow(generarFilaCSV_Base(d, 'primera', 'sjogren'), d, 'primera', 'sjogren');
}

function generarFilaCSV_SJOGREN_Seguimiento(datos) {
    const d = { ...(datos || {}), diagnosticoPrimario: datos?.diagnosticoPrimario || 'sjogren' };
    return finalizeExportRow(generarFilaCSV_Base(d, 'seguimiento', 'sjogren'), d, 'seguimiento', 'sjogren');
}

function generarFilaCSV_EspA_PrimeraVisita(datos) {
    const d = { ...(datos || {}), diagnosticoPrimario: datos?.diagnosticoPrimario || 'espa' };
    return finalizeExportRow(generarFilaCSV_Base(d, 'primera', 'espa'), d, 'primera', 'espa');
}

function generarFilaCSV_EspA_Seguimiento(datos) {
    const d = { ...(datos || {}), diagnosticoPrimario: datos?.diagnosticoPrimario || 'espa' };
    return finalizeExportRow(generarFilaCSV_Base(d, 'seguimiento', 'espa'), d, 'seguimiento', 'espa');
}

function generarFilaCSV_APs_PrimeraVisita(datos) {
    const d = { ...(datos || {}), diagnosticoPrimario: datos?.diagnosticoPrimario || 'aps' };
    return finalizeExportRow(generarFilaCSV_Base(d, 'primera', 'aps'), d, 'primera', 'aps');
}

function generarFilaCSV_APs_Seguimiento(datos) {
    const d = { ...(datos || {}), diagnosticoPrimario: datos?.diagnosticoPrimario || 'aps' };
    return finalizeExportRow(generarFilaCSV_Base(d, 'seguimiento', 'aps'), d, 'seguimiento', 'aps');
}

function inferVisitTypeFromContext() {
    if (typeof window === 'undefined' || !window.location || !window.location.pathname) return '';
    const path = String(window.location.pathname).toLowerCase();
    if (path.includes('primera_visita')) return 'primera';
    if (path.includes('seguimiento')) return 'seguimiento';
    return '';
}

function normalizeVisitType(value) {
    const raw = String(value || '').trim().toLowerCase();
    if (raw === 'primera' || raw === 'seguimiento') return raw;
    return '';
}

function normalizeVisitDate(value) {
    const raw = String(value || '').trim();
    if (!raw) return '';
    const parsed = new Date(raw);
    if (!isNaN(parsed.getTime())) {
        return parsed.toISOString().slice(0, 10);
    }
    return raw;
}

function normalizeVisitIdentityValue(value) {
    return String(value || '')
        .trim()
        .toUpperCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
}

function buildVisitExportKey(datos, context) {
    const source = datos || {};
    const ctx = context || {};
    const cip = normalizeVisitIdentityValue(
        ctx.cip || source.cip || source.idPaciente || source.ID_Paciente || source.id
    );
    const fechaVisita = normalizeVisitDate(ctx.fechaVisita || source.fechaVisita || source.Fecha_Visita);
    const tipoVisita = normalizeVisitType(ctx.tipoVisita || source.tipoVisita || source.Tipo_Visita || inferVisitTypeFromContext());
    const diagnostico = normalizePathologyExport(ctx.diagnostico || source.diagnosticoPrimario || source.Diagnostico_Primario, source);

    if (!cip || !fechaVisita || !tipoVisita || !diagnostico) {
        return '';
    }

    return `${cip}__${fechaVisita}__${tipoVisita}__${diagnostico}`;
}

// ---------------------------------------------------------------------
// T20-01 (#621): puerta TXT→CSV efímera EN MEMORIA, camino automático.
// Estado privado del módulo: como máximo UNA autorización por instancia
// activa de página/visita. Sin Web Storage de ningún tipo: recargar,
// navegar a otra instancia o restaurar la página pierde la autorización
// por diseño. Los marcadores legacy del prerrequisito TXT y el posible
// legado histórico de filas pendientes no se leen, no se escriben y no
// se borran.
// ---------------------------------------------------------------------

let txtGateMemoryAuthorization = null; // { visitKey, payload } | null
let txtGateCopyAttempt = 0; // invalida resultados asíncronos en vuelo

let txtGateAttemptInFlight = false; // hay un resultado TXT pendiente de resolver

// C1 (revisión canónica T20-03, F1): retira TODO resultado TXT en vuelo. La
// edición invalidante, la restauración pageshow.persisted y cada nuevo TXT
// pasan por aquí: ningún callback tardío (clipboard, «Copiar» del modal,
// atestación, confirmación de descarga) puede autorizar ni mostrar éxito
// después. Scoped al intento en vuelo: sin intento pendiente no hay estado
// que retirar y el contador no se toca. Sin Web Storage.
function retireInFlightTxtGateResult() {
    if (!txtGateAttemptInFlight) return;
    txtGateAttemptInFlight = false;
    txtGateCopyAttempt += 1;
}

// T20-03 (#621): mensaje exacto del spec (historia 8) cuando existe una
// autorización para ESTA identidad de visita pero el payload exportable
// actual difiere del instantáneo autorizado por el TXT. Veraz: no declara
// que se pegó ni que se guardó nada en la historia clínica.
const TXT_GATE_CHANGED_MESSAGE = 'Los datos de la visita han cambiado desde el TXT. Vuelve a exportarlo y revisa que la historia clínica refleje la versión actual antes de generar el CSV';

function invalidateTxtExportDone() {
    txtGateMemoryAuthorization = null;
}

function canonicalizeTxtGatePayload(value) {
    // Serialización canónica (claves ordenadas) del payload exportable
    // recopilado por el formulario: permite comparar íntegramente sin
    // depender del orden de construcción del objeto. Nunca se persiste y
    // nunca se recorta: prohibido ignorar campos clínicos para autorizar.
    if (value === undefined || typeof value === 'function') return '\u0000no-serializable';
    if (value === null || typeof value !== 'object') return JSON.stringify(value);
    if (Array.isArray(value)) {
        return '[' + value.map(canonicalizeTxtGatePayload).join(',') + ']';
    }
    const keys = Object.keys(value).sort();
    return '{' + keys.map(function (key) {
        return JSON.stringify(key) + ':' + canonicalizeTxtGatePayload(value[key]);
    }).join(',') + '}';
}

function buildTxtGateMemoryEntry(datos, context) {
    if (!datos || typeof datos !== 'object') return null;
    const visitKey = buildVisitExportKey(datos, context);
    if (!visitKey) return null; // contexto de identidad vacío: fail-closed
    try {
        return { visitKey: visitKey, payload: canonicalizeTxtGatePayload(datos) };
    } catch (error) {
        return null;
    }
}

/**
 * Registra EN MEMORIA (nunca en Web Storage) que el TXT de esta visita se
 * copió con éxito por clipboard, asociando la instantánea del payload
 * exportable actual. Devuelve false si falta el contexto de identidad
 * (fail-closed).
 */
function markTxtExportDone(datos, context) {
    const entry = buildTxtGateMemoryEntry(datos, context);
    if (!entry) return false;
    txtGateMemoryAuthorization = entry;
    return true;
}

/**
 * Autorización válida solo si existe, corresponde a esta instancia de
 * visita (misma identidad) y el payload exportable actual es idéntico al
 * del TXT confirmado. Nunca consulta almacenamiento ni marcadores legacy;
 * un payload distinto jamás se autoriza, ni siquiera transitoriamente.
 */
function hasTxtExportDone(datos, context) {
    const entry = buildTxtGateMemoryEntry(datos, context);
    if (!entry || !txtGateMemoryAuthorization) return false;
    if (txtGateMemoryAuthorization.visitKey !== entry.visitKey) return false;
    return txtGateMemoryAuthorization.payload === entry.payload;
}

/**
 * T20-03 (#621, historia 8) + C1 (revisión canónica F3): true EXACTAMENTE
 * cuando existe una autorización para el TXT de ESTA sesión pero los datos
 * exportables actuales difieren de lo confirmado — en el payload O en los
 * campos de identidad/contexto que alteran visitKey (CIP, fecha de visita,
 * tipo, diagnóstico primario). Solo distingue el motivo del bloqueo para el
 * mensaje: nunca autoriza, nunca consulta almacenamiento ni marcadores
 * legacy. Sin autorización alguna registrada en esta instancia devuelve
 * false: ese caso sigue mostrando el mensaje de prerequisito.
 */
function hasTxtExportChangedSinceTxt(datos, context) {
    if (!txtGateMemoryAuthorization) return false; // nunca hubo TXT en esta instancia
    const entry = buildTxtGateMemoryEntry(datos, context);
    if (!entry) return true; // identidad actual incompleta frente al TXT autorizado: fail-closed
    if (txtGateMemoryAuthorization.visitKey !== entry.visitKey) return true;
    return txtGateMemoryAuthorization.payload !== entry.payload;
}

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    // Restauración desde bfcache (pageshow.persisted): la página vuelve de
    // otra instancia de navegación; la autorización efímera se pierde y todo
    // resultado TXT en vuelo se retira (spec historia 11; C1 F1).
    window.addEventListener('pageshow', function (event) {
        if (event && event.persisted === true) {
            invalidateTxtExportDone();
            retireInFlightTxtGateResult();
        }
    });
}

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    // C1 (revisión canónica F1): una edición mientras hay un resultado TXT
    // en vuelo retira ese resultado antes de que resuelva — sin permiso
    // tardío, sin toast de éxito tardío, sin modal tardío. Escuchadores de
    // captura en document: cubren cualquier campo del formulario real.
    // Scoped al intento en vuelo: sin intento pendiente no se toca nada
    // (los modales de FH/CSV no dependen de este contador y su
    // comportamiento no cambia; cero Web Storage).
    document.addEventListener('input', retireInFlightTxtGateResult, true);
    document.addEventListener('change', retireInFlightTxtGateResult, true);
}

/**
 * C1 (revisión canónica F5): despacho compartido del mensaje de bloqueo de
 * la puerta TXT→CSV. El texto exacto (prerequisito o discrepancia, historia
 * 8) se elige EN CADA consumidor — la aserción aceptada
 * `check:reuma:pending-retirement` (C1/C2) fija el literal de prerequisito
 * dentro del cuerpo de ambas rutas —; este helper solo elimina la
 * duplicación del despacho de notificación (mostrarNotificacion/alert).
 */
function notifyTxtGateBlock(message) {
    if (typeof HubTools?.utils?.mostrarNotificacion === 'function') {
        HubTools.utils.mostrarNotificacion(message, 'error');
    } else {
        alert(message);
    }
}

function openManualCopyModal(texto, titulo, mensaje) {
    if (typeof HubTools?.form?.mostrarModalTexto === 'function') {
        HubTools.form.mostrarModalTexto(texto, titulo, mensaje);
        return true;
    }
    return false;
}

function writeExportClipboard(text) {
    try {
        if (typeof navigator.clipboard?.writeText === 'function') {
            return navigator.clipboard.writeText(text);
        }

        // La vista HTTP privada carece de Clipboard API. En el mismo gesto,
        // el evento nativo permite copiar texto sin mover el foco ni la selección.
        if (navigator.userActivation?.isActive && typeof document.execCommand === 'function') {
            let wroteText = false;
            const onCopy = (event) => {
                if (!event.isTrusted || !event.clipboardData) return;
                event.clipboardData.setData('text/plain', text);
                event.preventDefault();
                wroteText = true;
            };
            document.addEventListener('copy', onCopy, true);
            try {
                if (document.execCommand('copy') && wroteText) {
                    return Promise.resolve();
                }
            } finally {
                document.removeEventListener('copy', onCopy, true);
            }
        }
        return Promise.reject(new Error('No se pudo escribir en el portapapeles'));
    } catch (error) {
        return Promise.reject(error);
    }
}

function copyTextWithFallback(textToCopy, options) {
    const config = options || {};
    // T21-02: fallback manual compartido. El modal existente
    // (`openManualCopyModal`) es el ÚNICO feedback de esta ruta; sin modal
    // disponible se re-lanza el fallo veraz (rechazo), nunca un éxito falso.
    // Misma semántica de resultados que antes: `false` == modal manual
    // abierto (la copia automática no ocurrió); rechazo == no había vía
    // manual. No altera el éxito real de la Clipboard API.
    const openManualFallback = (error) => {
        const manualOpened = openManualCopyModal(config.manualText || textToCopy, config.modalTitle, config.modalMessage);
        if (!manualOpened) {
            throw error;
        }
        if (typeof HubTools?.utils?.mostrarNotificacion === 'function' && config.manualNotification) {
            HubTools.utils.mostrarNotificacion(config.manualNotification, 'info');
        }
        return false;
    };
    return writeExportClipboard(textToCopy).catch(openManualFallback);
}

/**
 * Entrega compartida de una fila ya proyectada (F5.4C, #464): única ruta de
 * copia/checklist para `exportarYCopiarCSV` (boundary-direct, #457) y
 * `exportarAct497` (ruta acto de visita). No decide dominio ni proyecta; solo
 * materializa el transporte visible (portapapeles + modal manual).
 */
function entregarFilaProyectadaCSV(csvData, hojaExcel, diagnosticoNormalizado, tipoVisita) {
    console.log(`📋 CSV generado para hoja: ${hojaExcel}`);

    // Copiar al portapapeles con fallback a modal de copia manual
    copyTextWithFallback(csvData, {
        manualText: csvData,
        modalTitle: 'Copia manual de CSV',
        modalMessage: 'No se pudo copiar autom\u00e1ticamente. Copie el texto y p\u00e9guelo en la hoja ' + hojaExcel + '.',
        manualNotification: 'No se pudo copiar autom\u00e1ticamente. Use la ventana de copia manual.'
    }).then(function(result) {
        // WO-REUMA-EXPORT-SAFETY-18B-c: `copyTextWithFallback` resuelve `false`
        // exactamente cuando abrió el modal de copia manual (la copia automática
        // falló). En ese caso la UI no debe afirmar que hubo copia: el checklist
        // post-export solo se muestra cuando el portapapeles realmente aceptó
        // el texto (T3 #583: sin toast genérico de éxito; el checklist es la UX
        // de éxito real). El modal manual y su notificación info son el único
        // feedback de la ruta de fallback.
        if (result === false) {
            console.warn('\u26a0 Copia autom\u00e1tica no disponible; se abri\u00f3 el modal de copia manual.');
            // WO-REUMA-EXPORT-SAFETY-18D-C1 (F1): esta entrega NO copi\u00f3. Si una
            // entrega anterior dej\u00f3 el checklist de \u00e9xito visible (ventana de 15 s),
            // ese elemento afirmar\u00eda ahora una copia autom\u00e1tica que no ocurri\u00f3
            // (WO:20). Sin copia real no puede quedar ning\u00fan checklist visible.
            var staleChecklist = document.getElementById('postExportChecklist');
            if (staleChecklist) staleChecklist.remove();
            return;
        }
        console.log('\u2713 Datos copiados al portapapeles');
        mostrarChecklistPostExport(hojaExcel, csvData.split('\t').length);
    }).catch(function(err) {
        console.error('\u274c Error al copiar al portapapeles:', err);
        // WO-REUMA-EXPORT-SAFETY-18D-C1 (F1): mismo contrato en la ruta de error
        // de copia: sin copia real, ning\u00fan checklist de \u00e9xito previo puede
        // seguir afirmando que se copi\u00f3.
        var staleChecklist = document.getElementById('postExportChecklist');
        if (staleChecklist) staleChecklist.remove();
        if (typeof HubTools !== 'undefined' && HubTools.utils && typeof HubTools.utils.mostrarNotificacion === 'function') {
            HubTools.utils.mostrarNotificacion('Error al copiar los datos al portapapeles.', 'error');
        } else {
            alert('Error al copiar los datos al portapapeles.');
        }
    });
}
/**
 * Función orquestadora para exportar y copiar datos CSV al portapapeles
 * @param {Object} datos - Datos del formulario
 * @param {string} tipoVisita - Tipo de visita ('primera' o 'seguimiento')
 * @param {string} diagnostico - Diagnóstico principal ('espa', 'aps')
 */
function filaCompletaReuma(datos, hoja, fila) {
    if (HubTools.data?.perfilLibro?.()?.version === 'reuma-r17') {
        try { return R17Puente.proyectar(datos,hoja,fila); }
        catch(e) {
            document.getElementById('postExportChecklist')?.remove();
            notifyTxtGateBlock('No se ha generado la fila R17. '+e.message);
            return null;
        }
    }
    if (typeof document === 'undefined' || !document.documentElement) return fila;
    const salida = HubTools.reumaProfile?.proyectarVisita(hoja, datos, fila);
    if (salida?.fila) return salida.fila;
    document.getElementById('postExportChecklist')?.remove();
    notifyTxtGateBlock(salida?.error || 'No se ha podido generar la fila completa. Recarga la aplicación.');
    return null;
}

function exportarYCopiarCSV(datos, tipoVisita, diagnostico) {
    console.log('📊 Iniciando exportación CSV:', { tipoVisita, diagnostico });
    
    try {
        // Validar parámetros
        if (!datos || typeof datos !== 'object') {
            throw new Error('Datos de formulario inválidos');
        }
        
        if (!tipoVisita || !diagnostico) {
            throw new Error('Faltan parámetros requeridos: tipoVisita y diagnostico');
        }

        const visitContext = {
            tipoVisita: tipoVisita,
            diagnostico: diagnostico
        };
        if (!hasTxtExportDone(datos, visitContext)) {
            // T20-03 + C1 (F3): mensaje de discrepancia exacto del spec
            // (historia 8) cuando el TXT de ESTA sesión existe pero los
            // datos exportables cambiaron — payload O identidad/contexto;
            // el mensaje de prerequisito se mantiene cuando no hay TXT.
            const legalMessage = hasTxtExportChangedSinceTxt(datos, visitContext)
                ? TXT_GATE_CHANGED_MESSAGE
                : 'Debe exportar TXT de esta visita antes de exportar CSV.';
            notifyTxtGateBlock(legalMessage);
            return false;
        }
        
        let csvData = '';
        let hojaExcel = '';
        const diagnosticoNormalizado = normalizePathologyExport(diagnostico, datos);

        // F5.3 (#457): la fila 497 se obtiene EXCLUSIVAMENTE a través de la
        // frontera de compatibilidad (HubTools.reumaExportBoundary), que
        // resuelve el generador legacy y valida el shape antes de exponerlo.
        // Sin frontera disponible o con shape incompatible: fail-closed, no se
        // trunca, rellena ni copia nada.
        const boundary = (typeof HubTools !== 'undefined' && HubTools.reumaExportBoundary &&
            typeof HubTools.reumaExportBoundary.generateLegacyRow497 === 'function')
            ? HubTools.reumaExportBoundary
            : null;
        if (!boundary) {
            throw new Error('Frontera de compatibilidad del export Reuma (497) no disponible');
        }
        const boundaryResult = boundary.generateLegacyRow497({ datos: datos, pathology: diagnosticoNormalizado, tipoVisita: tipoVisita });
        if (!boundaryResult || boundaryResult.ok !== true || typeof boundaryResult.row !== 'string') {
            const detalle = boundaryResult && boundaryResult.error
                ? `${boundaryResult.error.code}: ${boundaryResult.error.message}`
                : 'resultado sin error tipado';
            throw new Error(`Export v2 rechazado en la frontera de compatibilidad (${detalle})`);
        }
        csvData = boundaryResult.row;
        hojaExcel = (boundaryResult.meta && boundaryResult.meta.sheet) || '';
        if (!hojaExcel) {
            throw new Error('Export v2 sin hoja Excel determinada por la frontera de compatibilidad');
        }

        if (!csvData || csvData.trim() === '') {
            throw new Error('No se pudieron generar datos CSV');
        }
        
        csvData = filaCompletaReuma(datos, hojaExcel, csvData);
        if (!csvData) return false;
        entregarFilaProyectadaCSV(csvData, hojaExcel, diagnosticoNormalizado, tipoVisita);
        
    } catch (error) {
        console.error('❌ Error en exportarYCopiarCSV:', error);
        
        // Intentar mostrar notificación de error
        if (typeof HubTools !== 'undefined' && HubTools.utils && typeof HubTools.utils.mostrarNotificacion === 'function') {
            HubTools.utils.mostrarNotificacion(`Error al exportar CSV: ${error.message}`, 'error');
        } else {
            alert(`Error al exportar CSV: ${error.message}`);
        }
        return false;
    }
}

/**
 * Transporte de la ruta cutover (F5.4C, #464): recibe la proyección ya
 * resuelta por `HubTools.reumaLegacyExportAdapter.projectVisitAct497` y, una
 * vez validada (ok, fila string, meta de transporte completa), aplica la misma
 * compuerta TXT-antes-de-CSV y delega la entrega en el helper compartido. No
 * invoca la frontera ni generadores legacy, no muta `datos` y no reclama
 * persistencia.
 * @param {Object} proyeccion - Resultado de projectVisitAct497
 * @param {Object} datos - Datos explícitos del journey
 * @returns {boolean} - true si la proyección válida se entregó; false fail-closed
 */
function exportarAct497(proyeccion, datos) {
    if (!datos || typeof datos !== 'object') {
        return false;
    }
    if (!proyeccion || proyeccion.ok !== true || typeof proyeccion.row !== 'string' ||
        !proyeccion.meta || !proyeccion.meta.sheet || !proyeccion.meta.pathology || !proyeccion.meta.tipoVisita) {
        return false;
    }

    const visitContext = {
        tipoVisita: proyeccion.meta.tipoVisita,
        diagnostico: proyeccion.meta.pathology
    };
    if (!hasTxtExportDone(datos, visitContext)) {
        // T20-03: mismo contrato de mensajes que `exportarYCopiarCSV`
        // (historia 8 del spec): discrepancia exacta vs prerequisito.
        const legalMessage = hasTxtExportChangedSinceTxt(datos, visitContext)
            ? TXT_GATE_CHANGED_MESSAGE
            : 'Debe exportar TXT de esta visita antes de exportar CSV.';
        notifyTxtGateBlock(legalMessage);
        return false;
    }

    const filaLibro = filaCompletaReuma(datos, proyeccion.meta.sheet, proyeccion.row);
    if (!filaLibro) return false;
    entregarFilaProyectadaCSV(filaLibro, proyeccion.meta.sheet, proyeccion.meta.pathology, proyeccion.meta.tipoVisita);
    return true;
}
// Issue #1068 (Sil, 05-12): nota TXT de Reuma con estructura de informe.
// Helpers y funciones por apartado. Solo leen `datos`: no mutan, no infieren
// datos clínicos y nunca escriben un chip sin marcar como si fuera «no».
function notaGet(src, keys, fallback = '') {
    const lista = Array.isArray(keys) ? keys : [keys];
    for (const clave of lista) {
        let valor;
        if (typeof clave === 'string' && clave.includes('.')) {
            valor = clave.split('.').reduce(
                (acc, parte) => (acc !== undefined && acc !== null ? acc[parte] : undefined),
                src
            );
        } else {
            valor = src ? src[clave] : undefined;
        }
        if (valor !== undefined && valor !== null && String(valor).trim() !== '') {
            return valor;
        }
    }
    return fallback;
}

function notaCrudo(value) {
    return value === undefined || value === null ? '' : String(value);
}

function notaTexto(value) {
    const raw = notaCrudo(value);
    if (!raw) return '';
    const lineas = [];
    raw.split(/\r?\n/).forEach((linea) => {
        const limpia = linea.replace(/[ \t]+$/g, '').trim();
        if (limpia) lineas.push(limpia);
    });
    return lineas.join('\n');
}

function notaEsDato(value) {
    const raw = notaTexto(value);
    if (!raw) return false;
    const upper = raw.toUpperCase();
    return upper !== 'ND' && upper !== 'NA' && upper !== 'N/A' && raw !== '-';
}

function notaNumero(value) {
    const raw = notaCrudo(value).trim();
    if (!raw) return '';
    return /^-?\d+(\.\d+)?$/.test(raw) ? raw.replace('.', ',') : raw;
}

function notaFecha(value) {
    const raw = notaCrudo(value).trim();
    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
    if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
    return raw;
}

function notaDato(value) {
    const raw = notaCrudo(value).trim();
    if (!raw) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return notaFecha(raw);
    return notaNumero(raw);
}

function notaPositivo(value) {
    const raw = notaCrudo(value).trim();
    if (!raw) return '';
    const numero = Number(raw.replace(',', '.'));
    if (Number.isFinite(numero) && numero > 0) return notaNumero(raw);
    return '';
}

// #1083: un índice rellenado sale aunque valga 0; solo el vacío/no numérico se omite.
function notaIndice(value) {
    const raw = notaCrudo(value).trim();
    if (!raw) return '';
    const numero = Number(raw.replace(',', '.'));
    if (Number.isFinite(numero) && numero >= 0) return notaNumero(raw);
    return '';
}

function notaConPunto(texto) {
    const raw = notaCrudo(texto).trim();
    if (!raw) return '';
    return /[.?!]$/.test(raw) ? raw : `${raw}.`;
}

function notaCategoriaSimple(value) {
    let raw = notaCrudo(value).replace(/\s+/g, ' ').trim();
    if (!raw) return '';
    raw = raw.replace(/\s*\([^)]*\)\s*$/, '').trim();
    raw = raw.replace(/^actividad\s+/i, '').trim();
    if (!raw) return '';
    const categoria = raw.toLowerCase();
    if (categoria === 'incompleto' || categoria === 'incompleta') return '';
    return categoria;
}

function notaIndiceConCategoria(value) {
    const raw = notaCrudo(value).replace(/\s+/g, ' ').trim();
    const coincidencia = /^(\d+(?:[.,]\d+)?)/.exec(raw);
    if (!coincidencia) return '';
    const numero = notaNumero(coincidencia[1]); // un 0 calculado (remisión) es dato
    const resto = raw.slice(coincidencia[1].length).replace(/^\s*[-–—:]?\s*/, '');
    const categoria = notaCategoriaSimple(resto);
    return categoria ? `${numero} (${categoria})` : numero;
}

function notaCategoriaActividad(value, key) {
    const raw = notaCrudo(value).trim();
    if (!raw) return '';
    const rule = HubTools.dashboard.activityCutoffs[key].bands;
    const level = rule.level(Number(raw.replace(',', '.')));
    return level === null ? '' : rule.notes[level];
}

function notaCategoriaDas28(value) {
    return notaCategoriaActividad(value, 'das28');
}

function notaCategoriaAsdas(value) {
    return notaCategoriaActividad(value, 'asdas');
}

function notaTextoAcr(value) {
    let raw = notaCrudo(value).replace(/\s+/g, ' ').trim();
    if (!raw) return '';
    raw = raw.replace(/\s*\([^)]*\)\s*$/, '').trim();
    if (!raw) return '';
    return raw.charAt(0).toLowerCase() + raw.slice(1);
}

function notaTextoAsas(value) {
    const raw = notaCrudo(value).replace(/\s+/g, ' ').trim().toLowerCase();
    if (!raw) return '';
    return raw.replace(/^criterios\s+asas\s+/, '');
}

function notaTextoCaspar(value) {
    const raw = notaCrudo(value).replace(/\s+/g, ' ').trim().toLowerCase();
    if (!raw) return '';
    return raw.replace(/\s*caspar\s*$/, '').trim();
}

function notaEstadoBiomarcador(value) {
    const raw = notaCrudo(value).trim().toUpperCase();
    if (raw === 'POSITIVO') return 'positivo';
    if (raw === 'NEGATIVO') return 'negativo';
    return '';
}

function notaPalabrasChips(obj, mapa) {
    const source = obj || {};
    return mapa
        .filter(([clave]) => notaCrudo(source[clave]).trim().toUpperCase() === 'SI')
        .map(([, palabra]) => palabra);
}

function notaListaFarmacos(entries) {
    if (!Array.isArray(entries)) return '';
    return entries
        .map((entry) => {
            const item = entry || {};
            const farmaco = notaCrudo(item.farmaco).trim();
            if (!farmaco || farmaco.toLowerCase() === 'no') return '';
            const partes = [farmaco];
            const dosis = notaCrudo(item.dosis).trim();
            if (dosis) partes.push(dosis);
            let pauta = notaCrudo(item.pauta).trim();
            if (pauta.toUpperCase() === 'OTRO') pauta = notaCrudo(item.pautaOtro).trim();
            if (pauta) partes.push(pauta.toLowerCase());
            return partes.join(' ');
        })
        .filter(Boolean)
        .join(', ');
}

function notaListaPlan(datos, clave, farmaco, dosis) {
    const entradas = datos ? datos[clave] : undefined;
    if (Array.isArray(entradas)) return notaListaFarmacos(entradas);
    return notaListaFarmacos([{ farmaco, dosis }]);
}

function notaLineaTratamiento(etiqueta, grupos) {
    const partes = grupos
        .filter(([, lista]) => lista)
        .map(([nombre, lista]) => `${nombre}: ${lista}`);
    return partes.length ? `${etiqueta}: ${partes.join('; ')}.` : '';
}

function notaListaArticulaciones(ids) {
    const lista = Array.isArray(ids) ? ids.map((id) => String(id || '')) : [];
    const tipos = [
        ['mcf', 'MCF', true],
        ['ifp', 'IFP', true],
        ['ifd', 'IFD', true],
        ['mtf', 'MTF', true],
        ['ifpie', 'IF del pie ', true],
        ['atm', 'temporomandibular', false],
        ['ec', 'esternoclavicular', false],
        ['ac', 'acromioclavicular', false],
        ['mediotarsiana', 'mediotarsiana', false],
        ['muneca', 'muñeca', false],
        ['codo', 'codo', false],
        ['hombro', 'hombro', false],
        ['cadera', 'cadera', false],
        ['rodilla', 'rodilla', false],
        ['tobillo', 'tobillo', false]
    ];
    const lados = [['derecha', 'derecho', 'dcha.'], ['izquierda', 'izquierdo', 'izq.']];
    const grupos = [];
    tipos.forEach(([tipo, palabra, numerada]) => {
        lados.forEach(([femenino, masculino, sufijo]) => {
            const numeros = [];
            let suelta = false;
            lista.forEach((id) => {
                const partes = id.split('-');
                if (partes.length < 2) return;
                const coincidencia = /^([a-z]+)(\d+)$/.exec(partes[0]);
                const base = coincidencia ? coincidencia[1] : partes[0];
                if (base !== tipo) return;
                const lado = partes[partes.length - 1];
                if (lado !== femenino && lado !== masculino) return;
                if (numerada && coincidencia) numeros.push(Number(coincidencia[2]));
                else if (!numerada) suelta = true;
            });
            if (numerada && numeros.length) {
                const orden = [...new Set(numeros)].sort((a, b) => a - b);
                const etiquetas = orden.map((numero) => tipo === 'ifp' && numero === 1 ? 'IF del pulgar' : `${palabra}${numero}`);
                const union = etiquetas.length === 1
                    ? etiquetas[0]
                    : `${etiquetas.slice(0, -1).join(', ')} y ${etiquetas[etiquetas.length - 1]}`;
                grupos.push(`${union} ${sufijo}`);
            } else if (!numerada && suelta) {
                grupos.push(`${palabra} ${sufijo}`);
            }
        });
    });
    return grupos.join(', ');
}

function notaListaDactilitis(ids) {
    const lista = Array.isArray(ids) ? ids.map((id) => String(id || '')) : [];
    const dedos = [];
    lista.forEach((id) => {
        const coincidencia = /^dactilitis-dedo(\d+)-(mano|pie)-(derecha|derecho|izquierda|izquierdo)$/.exec(id);
        if (!coincidencia) return;
        const mano = coincidencia[2] === 'mano';
        const derecho = /derech/.test(coincidencia[3]);
        dedos.push({
            dedo: Number(coincidencia[1]),
            miembro: mano ? 'mano' : 'pie',
            lado: derecho ? (mano ? 'dcha.' : 'dcho.') : 'izq.',
            orden: (mano ? 0 : 10) + (derecho ? 0 : 5)
        });
    });
    dedos.sort((a, b) => a.dedo - b.dedo || a.orden - b.orden);
    return dedos.map((dedo) => `dedo ${dedo.dedo} ${dedo.miembro} ${dedo.lado}`);
}

function notaTipoVisita(datos) {
    const directo = normalizeVisitType(notaGet(datos, ['tipoVisita', 'Tipo_Visita']));
    if (directo) return directo;
    const tiene = (claves) => claves.some(
        (clave) => datos && Object.prototype.hasOwnProperty.call(datos, clave)
    );
    if (tiene(['sinCambiosComorbilidades', 'cambioSistemicosEntries', 'cambioFamesEntries', 'cambioBiologicosEntries'])) {
        return 'seguimiento';
    }
    if (tiene(['planFamesEntries', 'planSistemicosEntries', 'planBiologicosEntries'])) {
        return 'primera';
    }
    return inferVisitTypeFromContext();
}

function notaSeccionDiagnostico(datos, ctx) {
    const lineas = [];
    const secundario = notaTexto(notaGet(datos, ['diagnosticoSecundario', 'Diagnostico_Secundario']));
    let principal = '';
    if (ctx.nombre) {
        principal = ctx.codigo ? `${ctx.nombre} (CIE-10 ${ctx.codigo}).` : `${ctx.nombre}.`;
    } else {
        const crudo = notaTexto(notaGet(datos, ['diagnosticoPrimario', 'Diagnostico_Primario']));
        principal = crudo ? notaConPunto(crudo) : '';
    }
    if (principal && secundario) principal = `${principal} Secundario: ${notaConPunto(secundario)}`;
    if (principal) lineas.push(principal);
    const situacion = notaTexto(notaGet(datos, ['situacionDiagnostica', 'Situacion_Diagnostica']));
    if (situacion) lineas.push('Situación diagnóstica: ' + notaConPunto(situacion));
    const fecha = notaFecha(notaGet(datos, ['fechaDiagnostico', 'Fecha_Diagnostico']));
    if (fecha) lineas.push(`Fecha de diagnóstico: ${fecha}.`);
    if (ctx.ar) {
        const codigoConsulta = notaCrudo(notaGet(datos, ['codigoConsulta'])).trim();
        if (codigoConsulta) lineas.push(notaConPunto(`Consulta monográfica (código ${codigoConsulta})`));
    }
    return lineas;
}

function notaSeccionAntecedentes(datos) {
    const lineas = [];
    const ninguna = datos.ninguna || {};
    const comorbilidad = notaPalabrasChips(datos.comorbilidad, [
        ['hta', 'hipertensión'],
        ['dm', 'diabetes'],
        ['dlp', 'dislipemia'],
        ['ecv', 'evento cardiovascular'],
        ['gastritis', 'gastritis/úlcera'],
        ['obesidad', 'obesidad'],
        ['osteoporosis', 'osteoporosis'],
        ['gota', 'gota/hiperuricemia'],
        ['hidradenitis', 'hidradenitis supurativa'],
        ['esteatosis', 'esteatosis hepática']
    ]);
    if (comorbilidad.length) lineas.push(`Comorbilidades: ${comorbilidad.join(', ')}.`);
    else if (ninguna.comorbilidad === 'SI') lineas.push('Comorbilidades: ninguna.');
    else if (datos.sinCambiosComorbilidades === 'SI') lineas.push('Comorbilidades: sin cambios.');

    const familiares = notaPalabrasChips(datos.antecedentesFamiliares, [
        ['psoriasis', 'psoriasis'],
        ['artritis', 'espondiloartritis'],
        ['eii', 'EII'],
        ['uveitis', 'uveítis']
    ]);
    if (familiares.length) lineas.push(`Antecedentes familiares: ${familiares.join(', ')}.`);
    else if (ninguna.antecedentesFamiliares === 'SI') lineas.push('Antecedentes familiares: ninguna.');

    const toxicosObj = datos.toxicos || {};
    const toxicos = [];
    [['tabaco', 'tabaco'], ['alcohol', 'alcohol'], ['drogas', 'otras drogas']].forEach(([clave, palabra]) => {
        if (notaCrudo(toxicosObj[clave]).trim().toUpperCase() !== 'SI') return;
        const descripcion = notaTexto(toxicosObj[`${clave}_desc`]);
        toxicos.push(descripcion ? `${palabra} (${descripcion})` : palabra);
    });
    if (toxicos.length) lineas.push(`Tóxicos: ${toxicos.join(', ')}.`);
    else if (ninguna.toxicos === 'SI') lineas.push('Tóxicos: ninguna.');

    return lineas;
}

function notaSeccionAnamnesis(datos, ctx) {
    const lineas = [];
    const hechos = [];
    const inicio = notaFecha(notaGet(datos, ['inicioSintomas', 'Inicio_Sintomas']));
    if (inicio) hechos.push(`Inicio de síntomas: ${inicio}.`);

    if (ctx.espa || ctx.aps) {
        const inicioPsoriasis = notaFecha(notaGet(datos, ['inicioPsoriasis']));
        if (inicioPsoriasis) hechos.push(`Inicio de psoriasis: ${inicioPsoriasis}.`);
        const dolorAxial = notaCrudo(notaGet(datos, ['dolorAxial'])).trim().toLowerCase();
        const dolorAxialTexto = {
            inflamatorio: 'inflamatorio',
            mecanico: 'mecánico',
            mixto: 'mixto'
        }[dolorAxial];
        if (dolorAxialTexto) hechos.push(`Dolor axial: ${dolorAxialTexto}.`);
        const irradiacion = notaCrudo(notaGet(datos, ['irradiacionNalgas'])).trim().toLowerCase();
        const irradiacionTexto = {
            no: 'no',
            dcha: 'derecha',
            izq: 'izquierda',
            ambas: 'ambas'
        }[irradiacion];
        if (irradiacionTexto) hechos.push(`Irradiación a nalgas: ${irradiacionTexto}.`);
        if (ctx.aps) {
            const clinica = notaCrudo(notaGet(datos, ['clinicaAxialPresente'])).trim().toLowerCase();
            if (clinica === 'si') hechos.push('Clínica axial: sí.');
            else if (clinica === 'no') hechos.push('Clínica axial: no.');
        }
    }

    if (ctx.ar) {
        const rigidezAR = notaIndice(notaGet(datos, ['rigidezMatutinaAR']));
        const rigidezMin = notaIndice(notaGet(datos, ['rigidezMatutinaMin']));
        const duracionRigidez = notaPositivo(notaGet(datos, ['duracionRigidez']));
        const numero = (valor) => {
            const n = Number(String(valor).replace(',', '.'));
            return Number.isFinite(n) ? n : null;
        };
        if (rigidezAR && rigidezMin && numero(rigidezAR) !== numero(rigidezMin)) {
            hechos.push(`Rigidez matutina AR: ${rigidezAR} min · Rigidez matutina: ${rigidezMin} min.`);
        } else if (rigidezAR) {
            hechos.push(`Rigidez matutina: ${rigidezAR} min.`);
        } else {
            const minutos = duracionRigidez || rigidezMin;
            if (minutos) hechos.push(`Rigidez matutina: ${minutos} min.`);
            else if (notaCrudo(notaGet(datos, ['rigidezMatutina'])).trim().toLowerCase() === 'si') {
                hechos.push('Rigidez matutina: sí.');
            }
        }
    } else {
        const minutos = notaPositivo(notaGet(datos, ['rigidezMatutinaAR']))
            || notaPositivo(notaGet(datos, ['duracionRigidez']))
            || notaPositivo(notaGet(datos, ['rigidezMatutinaMin']));
        if (minutos) {
            hechos.push(`Rigidez matutina: ${minutos} min.`);
        } else if (notaCrudo(notaGet(datos, ['rigidezMatutina'])).trim().toLowerCase() === 'si') {
            hechos.push('Rigidez matutina: sí.');
        }
    }
    if (notaCrudo(notaGet(datos, ['dolorNocturno'])).trim().toUpperCase() === 'SI') {
        hechos.push('Dolor nocturno: sí.');
    }
    if (hechos.length) lineas.push(hechos.join(' '));

    if (ctx.ar) {
        const sequedad = [];
        if (notaCrudo(notaGet(datos, ['sequedadOcular'])).trim().toUpperCase() === 'SI') sequedad.push('ocular');
        if (notaCrudo(notaGet(datos, ['sequedadOral'])).trim().toUpperCase() === 'SI') sequedad.push('oral');
        if (sequedad.length === 2) lineas.push('Sequedad: ocular y oral.');
        else if (sequedad.length === 1) lineas.push(`Sequedad: ${sequedad[0]}.`);
    }

    const extra = notaPalabrasChips(datos.extraArticular, [
        ['digestiva', 'EII'],
        ['uveitis', 'uveítis'],
        ['psoriasis', 'psoriasis']
    ]);
    if (extra.length) lineas.push(`Manifestaciones extraarticulares: ${extra.join(', ')}.`);
    else if ((datos.ninguna || {}).extraArticular === 'SI') lineas.push('Manifestaciones extraarticulares: ninguna.');
    else if (datos.sinCambiosManifestaciones === 'SI') lineas.push('Manifestaciones extraarticulares: sin cambios.');

    if (ctx.ar) {
        const extraAr = notaPalabrasChips(datos.extraArticularAR, [
            ['pulmonar-niu', 'enfermedad pulmonar intersticial (NIU)'],
            ['pulmonar-nine', 'enfermedad pulmonar (NINE)'],
            ['nodulos-pulmonares', 'nódulos pulmonares'],
            ['derrame-pleural', 'derrame pleural'],
            ['epiescleritis', 'epiescleritis'],
            ['escleritis', 'escleritis'],
            ['queratitis', 'queratitis'],
            ['vasculitis', 'vasculitis reumatoide'],
            ['anemia', 'anemia de enfermedad crónica'],
            ['felty', 'síndrome de Felty'],
            ['neuropatia', 'neuropatía periférica'],
            ['mielopatia-cervical', 'mielopatía cervical'],
            ['pericarditis', 'pericarditis'],
            ['amiloidosis', 'amiloidosis']
        ]);
        if (extraAr.length) lineas.push(`Manifestaciones extraarticulares de AR: ${extraAr.join(', ')}.`);
        else if ((datos.ninguna || {}).extraArticularAR === 'SI') {
            lineas.push('Manifestaciones extraarticulares de AR: ninguna.');
        }
    }

    const dolorPeriferico = notaTexto(notaGet(datos, ['descripcionDolorPeriferico']));
    if (dolorPeriferico) lineas.push(notaConPunto(`Dolor periférico: ${dolorPeriferico}`));

    return lineas;
}

function notaSeccionManifestaciones(datos, ctx) {
    const lineas = [];
    if (ctx.les) {
        const sistemas = notaPalabrasChips(datos, [
            ['lesCutaneo', 'cutáneo'],
            ['lesArticular', 'articular'],
            ['lesRenal', 'renal'],
            ['lesNeurologico', 'neurológico'],
            ['lesHematologico', 'hematológico'],
            ['lesSeroso', 'seroso'],
            ['lesCardiopulmonar', 'cardiopulmonar'],
            ['lesVascular', 'vascular'],
            ['lesOcular', 'ocular'],
            ['lesOtros', 'otros']
        ]);
        const descripcion = notaTexto(notaGet(datos, ['lesManifestacionesDescripcion']));
        if (sistemas.length) lineas.push(`Sistemas afectados: ${sistemas.join(', ')}.`);
        if (descripcion) lineas.push(notaConPunto(`Descripción: ${descripcion}`));
    }
    if (ctx.sjogren) {
        const sistemas = notaPalabrasChips(datos, [
            ['sjogrenOcular', 'ocular'],
            ['sjogrenOral', 'oral'],
            ['sjogrenGlandular', 'glandular'],
            ['sjogrenArticular', 'articular'],
            ['sjogrenCutaneo', 'cutáneo'],
            ['sjogrenPulmonar', 'pulmonar'],
            ['sjogrenRenal', 'renal'],
            ['sjogrenNeurologico', 'neurológico'],
            ['sjogrenHematologico', 'hematológico'],
            ['sjogrenLinfomaRiesgo', 'riesgo de linfoma']
        ]);
        const descripcion = notaTexto(notaGet(datos, ['sjogrenManifestacionesDescripcion']));
        if (sistemas.length) lineas.push(`Sistemas afectados: ${sistemas.join(', ')}.`);
        if (descripcion) lineas.push(notaConPunto(`Descripción: ${descripcion}`));
    }
    return lineas;
}

function notaSeccionExploracion(datos, ctx) {
    const lineas = [];
    const etiquetaNad = ctx.ar ? 'NAD28' : (ctx.aps ? 'NAD68' : 'NAD');
    const etiquetaNat = ctx.ar ? 'NAT28' : (ctx.aps ? 'NAT66' : 'NAT');
    const nadLista = Array.isArray(datos.nad) ? datos.nad : [];
    const natLista = Array.isArray(datos.nat) ? datos.nat : [];
    const contar = (lista, valor) => {
        const numero = Number(notaCrudo(valor).replace(',', '.'));
        return Number.isFinite(numero) && numero > 0 ? numero : lista.length;
    };
    const nadCuenta = ctx.ar
        ? contar(nadLista, datos.das28NAD)
        : (ctx.aps ? contar(nadLista, datos.dapsaNAD68) : nadLista.length);
    const natCuenta = ctx.ar
        ? contar(natLista, datos.das28NAT)
        : (ctx.aps ? contar(natLista, datos.dapsaNAT66) : natLista.length);
    const lineaRecuento = (etiqueta, cuenta, lista) => {
        if (!(cuenta > 0) && !lista.length) return '';
        const textoLista = notaListaArticulaciones(lista);
        if (textoLista) return notaConPunto(`${etiqueta}: ${notaNumero(String(cuenta))} — ${textoLista}`);
        return `${etiqueta}: ${notaNumero(String(cuenta))}.`;
    };
    if(datos.medicacion?.r17) {
        for (const [modo, lista, rotulo, etiqueta] of [
            ['nad', nadLista, 'Dolorosas', ctx.aps ? 'NAD68' : 'NAD28'],
            ['nat', natLista, 'Tumefactas', ctx.aps ? 'NAT66' : 'NAT28']
        ]) {
            if (lista.length || document.getElementById(modo+'Negativo')?.checked) {
                const detalle = lista.length ? ' — ' + notaListaArticulaciones(lista) : '';
                lineas.push(notaConPunto(rotulo+' ('+etiqueta+'): '+lista.length+detalle));
            }
        }
    } else {
    const nadLinea = lineaRecuento(`Dolorosas (${etiquetaNad})`, nadCuenta, nadLista);
    if (nadLinea) lineas.push(nadLinea);
    const natLinea = lineaRecuento(`Tumefactas (${etiquetaNat})`, natCuenta, natLista);
    if (natLinea) lineas.push(natLinea);

    }
    if ((ctx.espa || ctx.aps) && Array.isArray(datos.dactilitis) && datos.dactilitis.length) {
        const dactilitis = notaListaDactilitis(datos.dactilitis);
        if (dactilitis) lineas.push(notaConPunto(`Dactilitis: ${dactilitis.join(', ')}`));
    }

    const psoriasis = notaPalabrasChips(datos.afectacionPsoriasis, [
        ['cuero-cabelludo', 'cuero cabelludo'],
        ['ungueal', 'ungueal'],
        ['extensora', 'superficie extensora'],
        ['pliegues', 'pliegues'],
        ['palmoplantar', 'palmoplantar']
    ]);
    if (psoriasis.length) lineas.push(notaConPunto(`Afectación de psoriasis: ${psoriasis.join(', ')}`));
    else if ((datos.ninguna || {}).afectacionPsoriasis === 'SI') lineas.push('Afectación de psoriasis: sin hallazgos.');
    const descripcionPsoriasis = ctx.aps ? notaTexto(notaGet(datos, ['psoriasisDescripcion'])) : '';
    if (descripcionPsoriasis) lineas.push(notaConPunto(`Descripción de la psoriasis: ${descripcionPsoriasis}`));

    const entesitis = notaPalabrasChips(datos.entesitis, [
        ['aquiles-der', 'Aquiles dcho.'],
        ['aquiles-izq', 'Aquiles izq.'],
        ['fascia-der', 'fascia plantar dcha.'],
        ['fascia-izq', 'fascia plantar izq.'],
        ['epicondilo-lat-der', 'epicóndilo lateral dcho.'],
        ['epicondilo-lat-izq', 'epicóndilo lateral izq.'],
        ['epicondilo-med-der', 'epicóndilo medial dcho.'],
        ['epicondilo-med-izq', 'epicóndilo medial izq.'],
        ['trocanter-der', 'trocánter mayor dcho.'],
        ['trocanter-izq', 'trocánter mayor izq.']
    ]);
    const otrasEntesitis = notaTexto(notaGet(datos, ['otrasEntesitis'])).replace(/[.]+$/, '');
    if (otrasEntesitis) entesitis.push(otrasEntesitis);
    if (entesitis.length) lineas.push(notaConPunto(`Entesitis: ${entesitis.join(', ')}`));
    else if ((datos.ninguna || {}).entesitis === 'SI') lineas.push('Entesitis: sin hallazgos.');

    const medidas = [];
    const peso = notaPositivo(notaGet(datos, ['peso']));
    if (peso) medidas.push(`Peso ${peso} kg`);
    const talla = notaPositivo(notaGet(datos, ['talla']));
    if (talla) medidas.push(`Talla ${talla} cm`);
    const imc = notaPositivo(notaGet(datos, ['imc']));
    if (imc) medidas.push(`IMC ${imc}`);
    const ta = notaTexto(notaGet(datos, ['ta']));
    if (ta) medidas.push(`TA ${ta}`);
    if (medidas.length) lineas.push(`${medidas.join(' · ')}.`);

    if (ctx.espa || ctx.aps) {
        const axial = [];
        [
            ['Schöber', 'schober'],
            ['Rotación cervical', 'rotacionCervical'],
            ['Flexión cervical', 'flexionCervical'],
            ['Distancia occipucio-pared', 'distanciaOP'],
            ['Distancia trago-pared', 'distanciaTP'],
            ['Expansión torácica', 'expansionToracica'],
            ['Distancia intermaleolar', 'distanciaIntermaleolar']
        ].forEach(([etiqueta, clave]) => {
            const valor = notaPositivo(notaGet(datos, [clave]));
            if (valor) axial.push(`${etiqueta} ${valor}`);
        });
        if (axial.length) lineas.push(`${axial.join(' · ')}.`);
    }

    const maniobras = notaTexto(notaGet(datos, ['maniobrasSacroiliacas']));
    if (maniobras) lineas.push(`Maniobras sacroilíacas: ${maniobras.toLowerCase()}.`);
    const comentariosSacroiliacas = notaTexto(notaGet(datos, ['comentariosSacroiliacas']));
    if (comentariosSacroiliacas) lineas.push(notaConPunto(`Comentarios sacroilíacos: ${comentariosSacroiliacas}`));
    if (notaCrudo(notaGet(datos, ['apofisalgia'])).trim().toUpperCase() === 'SI') lineas.push('Apofisalgia: sí.');
    const pielOjos = notaTexto(notaGet(datos, ['hallazgosPielOjos']));
    if (pielOjos) lineas.push(notaConPunto(`Piel y ojos: ${pielOjos}`));
    const otrasExploraciones = notaTexto(notaGet(datos, ['otrasExploraciones']));
    if (otrasExploraciones) lineas.push(notaConPunto(`Otras exploraciones: ${otrasExploraciones}`));
    if (ctx.ar && notaCrudo(notaGet(datos, ['nodulosReumatoideos'])).trim().toUpperCase() === 'SI') {
        const localizacion = notaTexto(notaGet(datos, ['nodulosLocalizacionTexto']));
        lineas.push(localizacion
            ? notaConPunto(`Nódulos reumatoideos: sí (${localizacion})`)
            : 'Nódulos reumatoideos: sí.');
    }

    return lineas;
}

function notaLineaInmunologia(etiqueta, items) {
    return items.length ? `${etiqueta}: ${items.join(' · ')}.` : '';
}

function notaAnadirLipidos(datos, items) {
    const colesterolTotal = notaPositivo(notaGet(datos, ['colesterolTotal']));
    if (colesterolTotal) items.push(`Colesterol total ${colesterolTotal} mg/dL`);
    const trigliceridos = notaPositivo(notaGet(datos, ['trigliceridos']));
    if (trigliceridos) items.push(`Triglicéridos ${trigliceridos} mg/dL`);
}

function notaSeccionPruebas(datos, ctx) {
    const lineas = [...(HubTools.analiticaReuma?.resumen(datos) || [])];
        if (datos.analiticaManual) datos = { ...datos, pcr:'', vsg:'', colesterolTotal:'', trigliceridos:'' };
    if (ctx.ar || ctx.espa || ctx.aps) {
        const analitica = [];
        const pcr = notaIndice(notaGet(datos, ['pcr'])); // un 0 informado es dato
        if (pcr) {
            const unidad = notaTexto(notaGet(datos, ['pcrUnit']));
            analitica.push(`PCR ${pcr}${unidad ? ` ${unidad}` : ''}`);
        }
        const vsg = notaPositivo(notaGet(datos, ['vsg']));
        if (vsg) analitica.push(`VSG ${vsg} mm/h`);
        const colesterolTotal = notaPositivo(notaGet(datos, ['colesterolTotal']));
        if (colesterolTotal) analitica.push(`Colesterol total ${colesterolTotal} mg/dL`);
        const trigliceridos = notaPositivo(notaGet(datos, ['trigliceridos']));
        if (trigliceridos) analitica.push(`Triglicéridos ${trigliceridos} mg/dL`);
        const fr = notaEstadoBiomarcador(notaGet(datos, ['fr']));
        if (fr) analitica.push(`FR ${fr}`);
        const acpa = notaEstadoBiomarcador(notaGet(datos, ['apcc']));
        if (acpa) analitica.push(`ACPA ${acpa}`);
        const hla = notaEstadoBiomarcador(notaGet(datos, ['hlaB27']));
        if (hla) analitica.push(`HLA-B27 ${hla}`);
        const ana = notaEstadoBiomarcador(notaGet(datos, ['ana']));
        if (ana) analitica.push(`ANA ${ana}`);
        if (analitica.length) lineas.push(`Analítica: ${analitica.join(' · ')}.`);
    }

    const otrosHallazgos = notaTexto(notaGet(datos, ['otrosHallazgosAnalitica']));
    if (otrosHallazgos) lineas.push(notaConPunto(`Otros hallazgos analíticos: ${otrosHallazgos}`));
    const radiografia = notaTexto(notaGet(datos, ['hallazgosRadiografia']));
    if (radiografia) lineas.push(notaConPunto(`Radiografía: ${radiografia}`));
    const rmn = notaTexto(notaGet(datos, ['hallazgosRMN']));
    if (rmn) lineas.push(notaConPunto(`RMN: ${rmn}`));

    if (ctx.les) {
        const inmuno = [];
        const anadir = (etiqueta, clave) => {
            const raw = notaGet(datos, [clave]);
            if (!notaEsDato(raw)) return;
            const valor = notaDato(raw);
            if (valor) inmuno.push(`${etiqueta} ${valor}`);
        };
        const medidas = HubTools.normalizer.medidasSistemicas(datos, 'les');
        inmuno.push(...medidas.inmuno);
        anadir('Anti-DNA', 'antiDnaLes');
        anadir('Anti-Sm', 'antiSmLes');
        anadir('Anti-Ro', 'antiRoLes');
        anadir('Anti-La', 'antiLaLes');
        anadir('C3', 'complementoC3');
        anadir('C4', 'complementoC4');
        // Analítica general aparte de la inmunología (Sil 05-12).
        const analitica = [];
        const anadirAnalitica = (etiqueta, clave) => {
            const raw = notaGet(datos, [clave]);
            if (!notaEsDato(raw)) return;
            const valor = notaDato(raw);
            if (valor) analitica.push(`${etiqueta} ${valor}`);
        };
        analitica.push(...medidas.analitica);
        anadirAnalitica('Creatinina', 'creatininaLes');
        anadirAnalitica('Proteinuria', 'proteinuriaLes');
        anadirAnalitica('Sedimento urinario', 'sedimentoUrinarioLes');
        anadirAnalitica('Hemograma', 'hemogramaAlteracionesLes');
        notaAnadirLipidos(datos, analitica);
        anadirAnalitica('Otros hallazgos', 'otrosHallazgosAnaliticaLes');
        const lineaAnalitica = notaLineaInmunologia('Analítica', analitica);
        if (lineaAnalitica) lineas.push(lineaAnalitica);
        const linea = notaLineaInmunologia('Inmunología', inmuno);
        if (linea) lineas.push(linea);
    }

    if (ctx.sjogren) {
        const inmuno = [];
        const anadir = (etiqueta, clave) => {
            const raw = notaGet(datos, [clave]);
            if (!notaEsDato(raw)) return;
            const valor = notaDato(raw);
            if (valor) inmuno.push(`${etiqueta} ${valor}`);
        };
        const medidas = HubTools.normalizer.medidasSistemicas(datos, 'sjogren');
        inmuno.push(...medidas.inmuno);
        anadir('Anti-Ro', 'antiRoSjogren');
        anadir('Anti-La', 'antiLaSjogren');
        anadir('C3', 'complementoC3Sjogren');
        anadir('C4', 'complementoC4Sjogren');
        anadir('Crioglobulinas', 'crioglobulinasSjogren');
        anadir('Proteinograma', 'proteinogramaSjogren');
        const analitica = [];
        const anadirAnalitica = (etiqueta, clave) => {
            const raw = notaGet(datos, [clave]);
            if (!notaEsDato(raw)) return;
            const valor = notaDato(raw);
            if (valor) analitica.push(`${etiqueta} ${valor}`);
        };
        analitica.push(...medidas.analitica);
        notaAnadirLipidos(datos, analitica);
        anadirAnalitica('Otros hallazgos', 'otrosHallazgosAnaliticaSjogren');
        const lineaAnalitica = notaLineaInmunologia('Analítica', analitica);
        if (lineaAnalitica) lineas.push(lineaAnalitica);
        const lineaInmuno = notaLineaInmunologia('Inmunología', inmuno);
        if (lineaInmuno) lineas.push(lineaInmuno);

        const pruebas = [];
        const anadirPrueba = (etiqueta, clave) => {
            const raw = notaGet(datos, [clave]);
            if (!notaEsDato(raw)) return;
            const valor = notaDato(raw);
            if (valor) pruebas.push(`${etiqueta} ${valor}`);
        };
        anadirPrueba('Biopsia de glándula salival', 'biopsiaGlandulaSalival');
        anadirPrueba('Schirmer', 'testSchirmer');
        anadirPrueba('Tinción ocular', 'tincionOcular');
        anadirPrueba('Flujo salival', 'flujoSalival');
        anadirPrueba('Ecografía glandular', 'ecografiaGlandular');
        const lineaPruebas = notaLineaInmunologia('Pruebas', pruebas);
        if (lineaPruebas) lineas.push(lineaPruebas);
    }

    if (ctx.ar && notaCrudo(notaGet(datos, ['erosionesRadiologicas'])).trim().toUpperCase() === 'SI') {
        const descripcion = notaTexto(notaGet(datos, ['erosionesDescripcionTexto']));
        lineas.push(descripcion
            ? notaConPunto(`Erosiones radiológicas: sí (${descripcion})`)
            : 'Erosiones radiológicas: sí.');
    }

    return lineas;
}

function notaLineaEva(datos, incluirMedico) {
    const eva = [];
    const anadir = (etiqueta, clave) => {
        const valor = notaIndice(notaGet(datos, [clave]));
        if (valor) eva.push(`${etiqueta} ${valor}`);
    };
    anadir('EVA global paciente', 'evaGlobal');
    anadir('EVA dolor', 'evaDolor');
    if (incluirMedico) anadir('EVA médico', 'evaMedico');
    anadir('EVA fatiga', 'evaFatiga');
    return eva.length ? `${eva.join(' · ')}.` : '';
}

function notaLineaRapid3(datos) {
    const total = notaIndice(notaGet(datos, ['rapid3Total']));
    if (!total) return '';
    const hayItems = ['rapid3Dolor', 'rapid3Global', 'rapid3Funcion'].some(
        (clave) => notaEsDato(notaGet(datos, [clave]))
    );
    if (!hayItems) return '';
    const categoria = notaCategoriaSimple(notaGet(datos, ['rapid3Categoria']));
    return categoria ? `${total} (${categoria})` : total;
}

const NOTA_HAQ_CATEGORIAS = [
    ['haqVestirse', 'Vestirse y Arreglarse'],
    ['haqLevantarse', 'Levantarse'],
    ['haqComer', 'Comer'],
    ['haqCaminar', 'Caminar'],
    ['haqHigiene', 'Higiene Personal'],
    ['haqAlcanzar', 'Alcanzar Objetos'],
    ['haqAgarrar', 'Agarrar y Abrir Objetos'],
    ['haqActividades', 'Actividades Cotidianas']
];

const NOTA_ACR_OPCIONES = [
    ['acrArticulaciones', {
        '0': '1 articulación grande (0 puntos)',
        '1': '2-10 articulaciones grandes (1 punto)',
        '2': '1-3 articulaciones pequeñas ± grandes (2 puntos)',
        '3': '4-10 articulaciones pequeñas ± grandes (3 puntos)',
        '5': '>10 articulaciones (al menos 1 pequeña) (5 puntos)'
    }],
    ['acrSerologia', {
        '0': 'FR negativo Y Anti-CCP negativo (0 puntos)',
        '2': 'FR positivo bajo O Anti-CCP positivo bajo (2 puntos)',
        '3': 'FR positivo alto O Anti-CCP positivo alto (3 puntos)'
    }],
    ['acrReactantes', {
        '0': 'PCR normal Y VSG normal (0 puntos)',
        '1': 'PCR anormal O VSG anormal (1 punto)'
    }],
    ['acrDuracion', {
        '0': '<6 semanas (0 puntos)',
        '1': '≥6 semanas (1 punto)'
    }]
];

function notaLineaHaqRespuestas(datos) {
    const ayudas = Array.isArray(datos.haqAyudas)
        ? datos.haqAyudas.map((valor) => String(valor).trim())
        : [];
    const partes = [];
    NOTA_HAQ_CATEGORIAS.forEach(([clave, nombre], indice) => {
        const puntuacion = notaIndice(notaGet(datos, [clave]));
        const usaAyudas = ayudas.includes(String(indice + 1));
        if (!puntuacion && !usaAyudas) return;
        if (puntuacion && usaAyudas) partes.push(`${nombre} ${puntuacion} (usa ayudas)`);
        else if (puntuacion) partes.push(`${nombre} ${puntuacion}`);
        else partes.push(`${nombre} (usa ayudas)`);
    });
    if (!partes.length) return '';
    const total = notaIndice(notaGet(datos, ['haqTotal']));
    const prefijo = total ? 'HAQ respuestas' : 'HAQ incompleto (sin índice)';
    return notaConPunto(`${prefijo}: ${partes.join(' · ')}`);
}

function notaLineaMdhaqRespuestas(datos) {
    const mdhaqData = datos.mdhaqData || {};
    const items = globalThis.NexusCuestionarios?.mdhaq?.items || [];
    const partes = [];
    items.forEach((item) => {
        const clave = `mdhaq${String(item.item).toUpperCase()}`;
        const valor = notaIndice(notaGet(mdhaqData, [clave]));
        if (!valor) return;
        partes.push(`${item.texto}: ${valor}`);
    });
    if (!partes.length) return '';
    const rapid3 = notaIndice(notaGet(datos, ['rapid3Total']));
    const prefijo = rapid3 ? 'MDHAQ respuestas' : 'MDHAQ incompleto (sin RAPID3)';
    return notaConPunto(`${prefijo}: ${partes.join('; ')}`);
}

function notaCriteriosAcrElegidos(datos) {
    const partes = [];
    NOTA_ACR_OPCIONES.forEach(([clave, opciones]) => {
        const valor = notaCrudo(notaGet(datos, [clave])).trim();
        if (valor && opciones[valor]) partes.push(opciones[valor]);
    });
    return partes.join(' · ');
}

function notaSeccionActividadAr(datos, ctx) {
    const lineas = [];
    const indices = [];
    const nadLista = Array.isArray(datos.nad) ? datos.nad : [];
    const natLista = Array.isArray(datos.nat) ? datos.nat : [];
    const sinArticulaciones = !nadLista.length && !natLista.length && !datos.nadNegativo && !datos.natNegativo;
    const avisoSinArticulaciones = sinArticulaciones ? ' (sin articulaciones marcadas)' : '';
    const das28Crp = notaIndice(notaGet(datos, ['das28CrpResult']));
    if (das28Crp) indices.push(`DAS28-PCR ${das28Crp} (${notaCategoriaDas28(notaGet(datos, ['das28CrpResult']))})${avisoSinArticulaciones}`);
    const das28Esr = notaIndice(notaGet(datos, ['das28EsrResult']));
    if (das28Esr) indices.push(`DAS28-VSG ${das28Esr} (${notaCategoriaDas28(notaGet(datos, ['das28EsrResult']))})${avisoSinArticulaciones}`);
    const cdai = notaIndiceConCategoria(notaGet(datos, ['cdaiResult']));
    if (cdai) indices.push(`CDAI ${cdai}${avisoSinArticulaciones}`);
    const sdai = notaIndiceConCategoria(notaGet(datos, ['sdaiResult']));
    if (sdai) indices.push(`SDAI ${sdai}${avisoSinArticulaciones}`);
    if (indices.length) lineas.push(`${indices.join(' · ')}.`);

    const funcion = [];
    const haq = notaIndice(notaGet(datos, ['haqTotal']));
    if (haq) funcion.push(`HAQ ${haq}`);
    const rapid3 = notaLineaRapid3(datos);
    if (rapid3) funcion.push(`RAPID3 ${rapid3}`);
    if (funcion.length) lineas.push(`${funcion.join(' · ')}.`);
    const haqRespuestas = notaLineaHaqRespuestas(datos);
    if (haqRespuestas) lineas.push(haqRespuestas);
    const mdhaqRespuestas = notaLineaMdhaqRespuestas(datos);
    if (mdhaqRespuestas) lineas.push(mdhaqRespuestas);

    const eva = notaLineaEva(datos, true);
    if (eva) lineas.push(eva);

    if (ctx.visita === 'primera') {
        const total = notaIndice(notaGet(datos, ['acrTotalResult']));
        const elegidos = notaCriteriosAcrElegidos(datos);
        if (total) {
            const texto = notaTextoAcr(notaGet(datos, ['acrResultadoTexto']));
            lineas.push(texto
                ? `Criterios ACR/EULAR 2010: ${total} (${texto}).`
                : `Criterios ACR/EULAR 2010: ${total}.`);
            if (elegidos) lineas.push(notaConPunto(`Criterios ACR/EULAR 2010 elegidos: ${elegidos}`));
        } else if (elegidos) {
            lineas.push(notaConPunto(`Criterios ACR/EULAR 2010 incompletos (sin puntuación): ${elegidos}`));
        }
    }
    return lineas;
}

function notaSeccionActividadEspa(datos) {
    const lineas = [];
    const indices = [];
    const basdai = notaIndice(notaGet(datos, ['basdaiResult']));
    if (basdai) indices.push(`BASDAI ${basdai}`);
    const asdasCrp = notaIndice(notaGet(datos, ['asdasCrpResult']));
    if (asdasCrp) indices.push(`ASDAS-PCR ${asdasCrp} (${notaCategoriaAsdas(notaGet(datos, ['asdasCrpResult']))})`);
    const asdasEsr = notaIndice(notaGet(datos, ['asdasEsrResult']));
    if (asdasEsr) indices.push(`ASDAS-VSG ${asdasEsr} (${notaCategoriaAsdas(notaGet(datos, ['asdasEsrResult']))})`);
    if (indices.length) lineas.push(`${indices.join(' · ')}.`);

    // BASFI (#1075): vacío si falta algún ítem, así que un 0 aquí es real y se muestra.
    const basfi = notaNumero(notaGet(datos, ['basfiResult']));
    if (basfi) lineas.push(`BASFI ${basfi}.`);

    const eva = notaLineaEva(datos, false);
    if (eva) lineas.push(eva);

    const asas = notaPositivo(notaGet(datos, ['asasCriteriosCumplidos']));
    if (asas) {
        const texto = notaTextoAsas(notaGet(datos, ['asasResultado']));
        lineas.push(texto
            ? `Criterios ASAS: ${asas} (${texto}).`
            : `Criterios ASAS: ${asas}.`);
    }
    return lineas;
}

function notaSeccionActividadAps(datos) {
    const lineas = [];
    const indices = [];
    const dapsa = notaIndice(notaGet(datos, ['dapsaResult']));
    if (dapsa) {
        const categoria = notaCategoriaSimple(notaGet(datos, ['dapsaCategoria']));
        indices.push(categoria ? `DAPSA ${dapsa} (${categoria})` : `DAPSA ${dapsa}`);
    }
    const pasi = notaIndice(notaGet(datos, ['pasiScore']));
    if (pasi) indices.push(`PASI ${pasi}`);
    const bsa = notaIndice(notaGet(datos, ['bsaPercentage']));
    if (bsa) indices.push(`BSA ${bsa} %`);
    const lei = notaPositivo(notaGet(datos, ['leiScore']));
    if (lei) indices.push(`LEI ${lei}`);
    if (indices.length) lineas.push(`${indices.join(' · ')}.`);
    if (!lei && (datos.ninguna || {}).lei === 'SI') lineas.push('LEI: sin hallazgos.');

    const funcion = [];
    const haq = notaIndice(notaGet(datos, ['haqTotal']));
    if (haq) funcion.push(`HAQ ${haq}`);
    const rapid3 = notaLineaRapid3(datos);
    if (rapid3) funcion.push(`RAPID3 ${rapid3}`);
    if (funcion.length) lineas.push(`${funcion.join(' · ')}.`);

    const eva = notaLineaEva(datos, false);
    if (eva) lineas.push(eva);

    const mda = getMdaNotaLinea(datos);
    if (mda) lineas.push(notaConPunto(mda));

    const caspar = notaPositivo(notaGet(datos, ['casparPuntuacion']));
    if (caspar) {
        const texto = notaTextoCaspar(notaGet(datos, ['casparResultado']));
        lineas.push(texto ? `CASPAR ${caspar} (${texto}).` : `CASPAR ${caspar}.`);
    }

    const asas = notaPositivo(notaGet(datos, ['asasCriteriosCumplidos']));
    if (asas) {
        const texto = notaTextoAsas(notaGet(datos, ['asasResultado']));
        lineas.push(texto
            ? `Criterios ASAS: ${asas} (${texto}).`
            : `Criterios ASAS: ${asas}.`);
    }
    return lineas;
}

function notaSeccionActividadLes(datos) {
    const lineas = [];
    const indices = [];
    const sledai = notaIndice(notaGet(datos, ['sledai2kResult'])) || notaIndice(notaGet(datos, ['sledaiResult']));
    if (sledai) indices.push(`SLEDAI-2K ${sledai}`);
    else if (Object.prototype.hasOwnProperty.call(datos, 'sledaiSeizure')) indices.push('SLEDAI-2K pendiente');
    const slicc = indiceExportable(datos, 'sliccSdi', ['sliccAcrSdi', 'SLICC_SDI', 'SLICC_ACR_SDI'], true);
    if (slicc) indices.push(`SLICC/ACR SDI ${slicc}`);
    if (indices.length) lineas.push(`${indices.join(' · ')}.`);

    const broteCrudo = notaTexto(notaGet(datos, ['broteActual']));
    if (HubTools.normalizer?.broteActivo?.(broteCrudo)) {
        const brote = broteCrudo.charAt(0).toLowerCase() + broteCrudo.slice(1);
        const tipo = notaTexto(notaGet(datos, ['tipoBrote']));
        lineas.push(tipo ? `Brote actual: ${brote} (${tipo}).` : notaConPunto(`Brote actual: ${brote}`));
    }

    const pro = [];
    const anadir = (etiqueta, clave) => {
        const valor = notaIndice(notaGet(datos, [clave]));
        if (valor) pro.push(`${etiqueta} ${valor}`);
    };
    anadir('Actividad global médico', 'actividadGlobalMedico');
    anadir('Actividad global paciente', 'actividadGlobalPaciente');
    pro.push(...HubTools.normalizer.medidasSistemicas(datos, 'les').pro);
    if (pro.length) lineas.push(`${pro.join(' · ')}.`);

    const calidad = notaTexto(notaGet(datos, ['calidadVidaComentarioLes']));
    if (calidad) lineas.push(notaConPunto(`Calidad de vida: ${calidad}`));
    return lineas;
}

function notaSeccionActividadSjogren(datos) {
    const lineas = [];
    const indices = [];
    const essdai = indiceExportable(datos, 'essdaiResult', ['essdaiResult', 'ESSDAI_Result'], true);
    if (essdai) indices.push(`ESSDAI ${essdai}`);
    const esspri = notaIndice(notaGet(datos, ['esspriResult']));
    if (esspri) indices.push(`ESSPRI ${esspri}`);
    if (indices.length) lineas.push(`${indices.join(' · ')}.`);

    const eva = [];
    [
        ['EVA sequedad oral', 'evaSequedadOral'],
        ['EVA sequedad ocular', 'evaSequedadOcular'],
    ].forEach(([etiqueta, clave]) => {
        const raw = notaGet(datos, [clave]);
        if (!notaEsDato(raw)) return;
        eva.push(`${etiqueta} ${notaNumero(raw)}`);
    });
    eva.push(...HubTools.normalizer.medidasSistemicas(datos, 'sjogren').pro);
    if (eva.length) lineas.push(`${eva.join(' · ')}.`);
    return lineas;
}

// Los datos heredados solo intervienen cuando el consumidor carece del bloque REU-09.
function notaTratamientoAnterior(datos) {
    const lineas = [];
    const actual = notaTexto(notaGet(datos, ['tratamientoActual', 'Tratamiento_Actual']));
    if (actual) {
        const desde = notaFecha(notaGet(datos, ['fechaInicioTratamiento', 'Fecha_Inicio_Tratamiento']));
        lineas.push(notaConPunto(`Actual: ${actual}${desde ? ` (desde ${desde})` : ''}`));
    }

    const adherencia = notaTexto(notaGet(datos, ['tratamientoData.continuar.adherencia', 'adherencia']));
    const ajuste = notaTexto(notaGet(datos, ['tratamientoData.continuar.ajusteTerapeutico', 'ajusteTerapeutico']));
    const motivo = notaTexto(notaGet(datos, ['tratamientoData.cambio.motivoCambio', 'motivoCambio']));
    const efectosDesc = notaTexto(notaGet(datos, ['tratamientoData.cambio.descripcionEfectos', 'descripcionEfectos']));
    const efectosFlag = notaGet(datos, ['tratamientoData.cambio.efectosAdversos', 'efectosAdversos']) === true;
    const efectos = efectosDesc || (efectosFlag ? 'sí' : '');
    const decision = notaCrudo(notaGet(datos, ['decisionTerapeutica', 'Decision_Terapeutica'])).trim().toLowerCase();
    if (adherencia || ajuste || motivo || efectos) {
        const partes = [];
        if (decision === 'continuar' || decision === 'cambiar') partes.push(`Decisión: ${decision} tratamiento`);
        if (adherencia) partes.push(`Adherencia: ${adherencia}`);
        if (ajuste) partes.push(`Ajuste terapéutico: ${ajuste}`);
        if (motivo) partes.push(`Motivo del cambio: ${motivo}`);
        if (efectos) partes.push(`Efectos adversos: ${efectos}`);
        if (partes.length) lineas.push(notaConPunto(partes.join('. ')));
    }

    return lineas;
}

function notaPlanAnterior(datos) {
    const lineas = [];
    const plan = notaLineaTratamiento('Plan', [
        ['sistémico', notaListaPlan(datos, 'planSistemicosEntries', datos.sistemicoSelect, datos.sistemicoDose)],
        ['FAME', notaListaPlan(datos, 'planFamesEntries', datos.fameSelect, datos.fameDose)],
        ['biológico', notaListaPlan(datos, 'planBiologicosEntries', datos.biologicoSelect, datos.biologicoDose)]
    ]);
    if (plan) lineas.push(plan);

    const nuevo = notaLineaTratamiento('Nuevo', [
        ['sistémico', notaListaFarmacos(datos.cambioSistemicosEntries)],
        ['FAME', notaListaFarmacos(datos.cambioFamesEntries)],
        ['biológico', notaListaFarmacos(datos.cambioBiologicosEntries)]
    ]);
    if (nuevo) lineas.push(nuevo);

    return lineas;
}

function notaDecisionesMedicacion(medicacion) {
    if (medicacion.r17) return HubTools.medicacionUI.nota(medicacion);
    const lineas = [];
    const formato = HubTools.pharmacy.formatoPrescripcion;
    for (const linea of medicacion.lineas) {
        const { decision, anterior, actual, adherencia, motivo, efectos, detalle } = linea;
        if (!decision) continue;
        const partes = [];
        if (decision === 'Mantener') {
            partes.push('Mantener ' + formato(actual));
            if (adherencia) partes.push('Adherencia: ' + adherencia);
        } else if (decision === 'Prescribir') {
            partes.push('Prescripción: ' + formato(actual));
        } else if (decision === 'Ajustar' || decision === 'Discontinuar') {
            partes.push(decision === 'Ajustar'
                ? 'Ajustar de ' + formato(anterior) + ' a ' + formato(actual)
                : 'Discontinuar ' + formato(anterior));
            partes.push('Motivo: ' + (motivo || 'No consta'));
            if (efectos) partes.push('Efectos adversos: ' + efectos);
            if (efectos === 'Sí' && detalle) partes.push(detalle);
        }
        if (linea.finalidad) partes.push('Finalidad: ' + linea.finalidad);
        if (partes.length) lineas.push(notaConPunto(partes.join('. ')));
    }
    const observaciones = notaTexto(medicacion.observaciones);
    if (observaciones) lineas.push(notaConPunto('Observaciones: ' + observaciones));
    return lineas;
}

function notaSeccionTratamiento(datos, ctx) {
    const lineas = datos.medicacion ? [] : notaTratamientoAnterior(datos);
    const previo = notaLineaTratamiento('Previo', [
        ['sistémico', notaListaFarmacos(datos.previoSistemicosEntries)],
        ['FAME', notaListaFarmacos(datos.previoFamesEntries)],
        ['biológico', notaListaFarmacos(datos.previoBiologicosEntries)]
    ]);
    if (previo) lineas.push(previo);

    lineas.push(...(datos.medicacion ? notaDecisionesMedicacion(datos.medicacion) : notaPlanAnterior(datos)));

    const psoriasis = notaLineaTratamiento('Psoriasis', [
        ['sistémico', notaListaFarmacos(datos.psoriasisSistemicosEntries)],
        ['tópico', notaListaFarmacos(datos.psoriasisTopicosEntries)],
        ['fototerapia', notaListaFarmacos(datos.psoriasisFototerapiasEntries)]
    ]);
    if (psoriasis) lineas.push(psoriasis);

    if (ctx.les) {
        const prednisona = notaPositivo(notaGet(datos, ['dosisPrednisona', 'Dosis_Prednisona']));
        if (prednisona) lineas.push(`Prednisona: ${prednisona} mg/día.`);
    }
    if (ctx.sjogren) {
        const sintomatico = notaTexto(notaGet(datos, ['tratSintomaticoSequedad']));
        const dosisSintomatico = notaTexto(notaGet(datos, ['tratSintomaticoSequedadDosis']));
        if (sintomatico) {
            const valores = [sintomatico, dosisSintomatico].filter(Boolean).join(' ');
            lineas.push(notaConPunto(`Sintomático de la sequedad: ${valores}`));
        }
        const inmunomodulador = notaTexto(notaGet(datos, ['tratInmunomodulador']));
        const dosisInmunomodulador = notaTexto(notaGet(datos, ['tratInmunomoduladorDosis']));
        if (inmunomodulador) {
            const valores = [inmunomodulador, dosisInmunomodulador].filter(Boolean).join(' ');
            lineas.push(notaConPunto(`Inmunomodulador: ${valores}`));
        }
    }
    return lineas;
}

function notaEstadoPrebiologico(value) {
    const raw = notaCrudo(value).trim();
    if (!raw) return '';
    if (raw === 'NO_SOLICITADA') return 'no solicitada';
    if (raw === 'SOLICITADA_PENDIENTE') return 'solicitada, pendiente';
    if (raw === 'OK') return 'correcta';
    return raw.toLowerCase().replace(/_/g, ' ');
}

function notaSeccionPrebiologico(datos) {
    const lineas = [];
    if (datos.cribado) {
        const resumen = HubTools.cribado.nota(datos.cribado);
        if (resumen) lineas.push('Cribado informado: ' + resumen + '.');
    }
    const analitica = notaEstadoPrebiologico(notaGet(datos, ['estadoPrebiologicoAnalitica', 'Estado_Prebiologico_Analitica']));
    const medicina = notaEstadoPrebiologico(notaGet(datos, ['estadoPrebiologicoMedicinaPreventiva', 'Estado_Prebiologico_Medicina_Preventiva']));
    const partes = [];
    if (analitica) partes.push(`Analítica: ${analitica}`);
    if (medicina) partes.push(`Medicina preventiva: ${medicina}`);
    if (partes.length) lineas.push(`${partes.join('. ')}.`);
    const observaciones = notaTexto(notaGet(datos, ['observacionesPrebiologico', 'Observaciones_Prebiologico']));
    if (observaciones) lineas.push(notaConPunto(`Observaciones: ${observaciones}`));
    return lineas;
}

function notaSeccionPlan(datos) {
    const fecha = notaFecha(notaGet(datos, ['fechaProximaRevision']));
    return fecha ? [`Próxima revisión: ${fecha}.`] : [];
}

function notaSeccionComentarios(datos) {
    const texto = notaTexto(notaGet(datos, ['comentariosAdicionales', 'Comentarios_Adicionales']));
    if (!texto) return [];
    const lineas = texto.split('\n');
    lineas[lineas.length - 1] = notaConPunto(lineas[lineas.length - 1]);
    return lineas;
}

/**
 * Genera el texto de la nota clínica formateada
 * @param {Object} datos - Datos del formulario
 * @returns {string} - Nota clínica formateada
 */
function generarNotaClinica(datos) {
    const src = datos || {};
    const pathology = normalizePathologyExport(notaGet(src, ['diagnosticoPrimario', 'Diagnostico_Primario']), src);
    const codigos = obtenerCodigoCie10Reuma(pathology);
    const nombres = {
        ar: 'Artritis reumatoide',
        espa: 'Espondiloartritis axial',
        aps: 'Artritis psoriásica',
        les: 'Lupus eritematoso sistémico',
        sjogren: 'Síndrome de Sjögren'
    };
    const ctx = {
        ar: pathology === 'ar',
        espa: pathology === 'espa',
        aps: pathology === 'aps',
        les: pathology === 'les',
        sjogren: pathology === 'sjogren',
        visita: notaTipoVisita(src),
        nombre: nombres[pathology] || '',
        codigo: codigos ? codigos.cie10 : ''
    };

    const lineas = [];
    const fecha = notaFecha(notaGet(src, ['fechaVisita', 'Fecha_Visita']));
    const tipo = ctx.visita === 'primera'
        ? 'PRIMERA VISITA'
        : (ctx.visita === 'seguimiento' ? 'SEGUIMIENTO' : '');
    lineas.push(['REUMATOLOGÍA', tipo, fecha].filter(Boolean).join(' · '));
    const profesional = notaTexto(notaGet(src, ['profesional', 'Profesional']));
    if (profesional && profesional.toLowerCase() !== 'no especificado') {
        lineas.push(`Profesional: ${profesional}`);
    }

    const secciones = [
        ['DIAGNÓSTICO', notaSeccionDiagnostico(src, ctx)],
        ['ANTECEDENTES', notaSeccionAntecedentes(src)],
        ['ANAMNESIS', notaSeccionAnamnesis(src, ctx)],
        ['MANIFESTACIONES', notaSeccionManifestaciones(src, ctx)],
        ['EXPLORACIÓN', notaSeccionExploracion(src, ctx)],
        ['PRUEBAS', notaSeccionPruebas(src, ctx)],
        ['ACTIVIDAD Y FUNCIÓN',
            ctx.ar ? notaSeccionActividadAr(src, ctx)
                : ctx.espa ? notaSeccionActividadEspa(src)
                    : ctx.aps ? notaSeccionActividadAps(src)
                        : ctx.les ? notaSeccionActividadLes(src)
                            : ctx.sjogren ? notaSeccionActividadSjogren(src)
                                : []
        ],
        ['EVOLUCIÓN Y VALORACIÓN', src.detalleReuma && (ctx.les || ctx.sjogren)
            ? [(ctx.les ? HubTools.lesVisita : HubTools.sjogrenVisita).nota(src.detalleReuma)].filter(Boolean) : []],
        ['TRATAMIENTO', notaSeccionTratamiento(src, ctx)],
        ['PREBIOLÓGICO', notaSeccionPrebiologico(src)],
        ['PLAN', notaSeccionPlan(src)],
        ['COMENTARIOS', notaSeccionComentarios(src)]
    ];

    secciones.forEach(([titulo, contenido]) => {
        if (!Array.isArray(contenido) || contenido.length === 0) return;
        lineas.push('');
        lineas.push(titulo);
        contenido.forEach((linea) => lineas.push(linea));
    });

    return lineas.join('\n');
}

/**
 * Genera y gestiona la exportación de una nota clínica en formato texto.
 * Intenta copiar el texto al portapapeles automáticamente. Si falla,
 * abre un modal para permitir la copia manual. Si el modal no está disponible,
 * ofrece la descarga del texto como un archivo .txt.
 * @param {Object} datos - Datos recopilados del formulario
 */
function exportarTXT(datos) {
    console.log('📄 === INICIANDO EXPORTAR TXT ===');
    console.log('📊 Datos recibidos:', datos);
    
    try {
        // Validar datos de entrada
        if (!datos || typeof datos !== 'object') {
            throw new Error('Datos de formulario inválidos');
        }
        
        // Generar el texto formateado
        const texto = generarNotaClinica(datos);
        console.log('📝 Texto generado:', texto.substring(0, 100) + '...');
        
        if (!texto || texto.trim() === '') {
            throw new Error('No se pudo generar el texto de la historia clínica');
        }

        // T20-01: una nueva exportación TXT invalida cualquier autorización
        // previa ANTES de iniciar la copia asíncrona; el resultado tardío de
        // un intento sustituido no autoriza ni muestra éxito (stale Promise).
        invalidateTxtExportDone();
        const txtGateAttemptId = ++txtGateCopyAttempt;
        // C1 (F1): esta generación queda EN VUELO hasta resolverse; una
        // edición invalidante o una restauración la retira mientras tanto.
        txtGateAttemptInFlight = true;
        
        writeExportClipboard(texto).then(() => {
            if (txtGateAttemptId !== txtGateCopyAttempt) {
                // Resultado en vuelo de una generación retirada (TXT más
                // nuevo, edición invalidante o restauración): sin permiso
                // tardío y sin afirmación de éxito sobre la visita actual.
                return;
            }
            console.log('✓ Historia clínica copiada al portapapeles.');
            if (typeof HubTools !== 'undefined' && HubTools.utils && typeof HubTools.utils.mostrarNotificacion === 'function') {
                HubTools.utils.mostrarNotificacion('Historia clínica copiada al portapapeles.', 'success');
            } else {
                alert('Historia clínica copiada al portapapeles.');
            }
            // T20-01: solo la copia real confirmada por clipboard autoriza el
            // CSV de esta instancia (autorización efímera en memoria con la
            // instantánea del payload exportable; sin Web Storage).
            markTxtExportDone(datos);
            txtGateAttemptInFlight = false; // C1 (F1): intento terminal
        }).catch(err => {
            console.error('❌ Error al copiar al portapapeles automáticamente:', err);

            // C1 (revisión canónica F2): un intento sustituido (TXT más
            // nuevo, edición invalidante o restauración) no realiza NINGÚN
            // efecto — ni abrir/reemplazar el modal de la visita actual, ni
            // iniciar descarga, ni notificación, ni autorización.
            if (txtGateAttemptId !== txtGateCopyAttempt) {
                return;
            }

            // Fallback: Mostrar en modal para copia manual
            if (typeof HubTools !== 'undefined' && HubTools.form && typeof HubTools.form.mostrarModalTexto === 'function') {
                console.warn('⚠ Fallo en copia automática. Mostrando en modal para copia manual.');
                const tituloModal = "Historia Clínica Generada - Copia Manual";
                const mensajeModal = "No se pudo copiar automáticamente al portapapeles. Puedes copiar el texto manualmente desde aquí, o confirmar con los botones de atestación si ya lo has copiado o guardado por tu cuenta:";
                // T20-02: controles de la puerta OPT-IN solo para este modal
                // del TXT Reuma. El éxito real de «Copiar» y las atestaciones
                // explícitas («He copiado el TXT» / «He guardado el TXT»)
                // autorizan la puerta efímera para ESTA instantánea del
                // payload; una exportación TXT más reciente invalida estos
                // callbacks (sin permiso tardío, sin doble toast). Los demás
                // consumidores del modal mantienen el contrato de 3 argumentos.
                const opcionesTxtGate = {
                    atestacionTxt: {
                        autorizarAlCopiar: function () {
                            if (txtGateAttemptId !== txtGateCopyAttempt) return false;
                            const autorizado = markTxtExportDone(datos);
                            if (autorizado) txtGateAttemptInFlight = false; // C1 (F1): intento terminal
                            return autorizado;
                        },
                        autorizarAlAtestar: function () {
                            if (txtGateAttemptId !== txtGateCopyAttempt) return false;
                            const autorizado = markTxtExportDone(datos);
                            if (autorizado) txtGateAttemptInFlight = false; // C1 (F1): intento terminal
                            if (autorizado && typeof HubTools.utils.mostrarNotificacion === 'function') {
                                HubTools.utils.mostrarNotificacion('TXT confirmado por el profesional.', 'success');
                            } else if (!autorizado && typeof HubTools.utils.mostrarNotificacion === 'function') {
                                HubTools.utils.mostrarNotificacion('No se pudo confirmar el TXT de esta visita. El CSV permanece bloqueado.', 'error');
                            }
                            return autorizado;
                        },
                    },
                };
                HubTools.form.mostrarModalTexto(texto, tituloModal, mensajeModal, opcionesTxtGate);

                if (typeof HubTools.utils.mostrarNotificacion === 'function') {
                    HubTools.utils.mostrarNotificacion('No se pudo copiar automáticamente. Puedes copiarla manualmente desde el modal.', 'info');
                }
                // T20-01: abrir el modal de copia manual NO autoriza el CSV;
                // solo el éxito real de «Copiar» o la atestación explícita
                // del profesional (T20-02) autorizan.
            } else {
                // Fallback robusto final: descargar como archivo .txt si el modal tampoco está disponible
                console.warn('⚠ Ni copia automática ni modal disponibles. Usando fallback de descarga...');
                if (typeof HubTools !== 'undefined' && HubTools.utils && typeof HubTools.utils.mostrarNotificacion === 'function') {
                    HubTools.utils.mostrarNotificacion('Error al copiar. Se descargará la historia clínica.', 'error');
                } else {
                    alert('Error al copiar. Se descargará la historia clínica.');
                }
                
                const timestamp = new Date().getTime();
                const filename = `historia_clinica_${datos.idPaciente || 'paciente'}_${timestamp}.txt`;
                
                const blob = new Blob([texto], { type: 'text/plain;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                
                const link = document.createElement('a');
                link.href = url;
                link.download = filename;
                link.style.display = 'none';
                
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                
                setTimeout(() => URL.revokeObjectURL(url), 100);

                // T20-02 + C1 (F4): la descarga por sí sola NUNCA autoriza el
                // CSV. Se presenta una confirmación explícita in-flow del
                // profesional (control nativo del navegador) VERAZ sobre lo
                // observado: la descarga se ha INICIADO — no se afirma que se
                // haya completado ni guardado nada; quien atestigua haber
                // copiado/guardado el archivo es el profesional. Cancelar —o
                // la ausencia de confirmación— deja la puerta cerrada con
                // instrucción de reintento. Nunca se afirma que el archivo se
                // haya pegado, validado o registrado en ningún sistema clínico.
                const atestacionDescarga = typeof window.confirm === 'function'
                    ? window.confirm('Se ha iniciado la descarga de la historia clínica como archivo .txt. ¿Confirmas que ya has copiado o guardado este TXT? Sin tu confirmación explícita, el CSV de esta visita sigue bloqueado.')
                    : false;
                const notificarResultadoDescarga = (mensaje, tipo) => {
                    if (typeof HubTools !== 'undefined' && HubTools.utils && typeof HubTools.utils.mostrarNotificacion === 'function') {
                        HubTools.utils.mostrarNotificacion(mensaje, tipo);
                    } else {
                        alert(mensaje);
                    }
                };
                if (txtGateAttemptId !== txtGateCopyAttempt) {
                    // Intento sustituido por una exportación más reciente:
                    // sin permiso tardío y sin toasts.
                } else {
                    // C1 (F1): la confirmación (aceptada o rechazada) cierra
                    // el intento; nada queda en vuelo para esta generación.
                    txtGateAttemptInFlight = false;
                    if (atestacionDescarga && markTxtExportDone(datos)) {
                        notificarResultadoDescarga('TXT confirmado por el profesional.', 'success');
                    } else {
                        notificarResultadoDescarga('No se confirmó la copia o descarga del TXT. El CSV de esta visita sigue bloqueado: repite «Exportar TXT» y confirma.', 'error');
                    }
                }
            }
        });
    } catch (error) {
        console.error('❌ Error en exportarTXT (generación de texto):', error);
        
        // Intentar mostrar notificación de error
        if (typeof HubTools !== 'undefined' && HubTools.utils && typeof HubTools.utils.mostrarNotificacion === 'function') {
            HubTools.utils.mostrarNotificacion(`Error al generar o exportar historia clínica: ${error.message}`, 'error');
        } else {
            alert(`Error al generar o exportar historia clínica: ${error.message}`);
        }
    }
}



function exportCohortToCSV(cohortData) {

    if (!cohortData || cohortData.length === 0) {

        HubTools.utils.mostrarNotificacion('No hay datos en la cohorte para exportar.', 'warning');

        return;

    }



    // 1. Definir las cabeceras del CSV

    const headers = [

        'ID_Paciente', 'Patologia', 'Sexo', 'Edad', 'Fecha_Visita',

        'BASDAI', 'ASDAS', 'HAQ', 'Tratamiento_Actual'

    ];

    const csvRows = [headers.join(',')];



    // 2. Iterar sobre la cohorte para crear cada fila del CSV

    cohortData.forEach(patient => {

        const row = [

            patient.ID_Paciente,

            patient.pathology,

            patient.Sexo,

            HubTools.utils.calcularEdad(patient.Fecha_Nacimiento),

            patient.Fecha_Visita,

            HubTools.normalizer.cohortScore(patient, 'basdaiResult') ?? '',

            HubTools.normalizer.cohortScore(patient, 'asdasCrpResult') ?? '',

            HubTools.normalizer.cohortScore(patient, 'haqResult') ?? '',

            `"${patient.Tratamiento_Actual || ''}"`

        ];

        csvRows.push(row.join(','));

    });



    // 3. Crear el Blob y la URL de descarga

    const csvString = csvRows.join('\n');

    const blob = new Blob(['\uFEFF' + csvString], { type: 'text/csv;charset=utf-8;' });

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.setAttribute('href', url);

    link.setAttribute('download', 'cohorte_exportada.csv');

    link.style.visibility = 'hidden';

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

}



// =====================================

// EXPOSICIÓN AL NAMESPACE HUBTOOLS

// =====================================



/**
 * Muestra checklist de pasos post-exportación tras copiar CSV al portapapeles
 */
function mostrarChecklistPostExport(hojaExcel, ancho = HubTools.reumaProfile.lab.cabeceras.length) {
    if (window.NexusBorradorReuma) window.NexusBorradorReuma.borrar();
    var prev = document.getElementById('postExportChecklist');
    if (prev) prev.remove();
    var el = document.createElement('div');
    el.id = 'postExportChecklist';
    el.className = 'post-export-checklist';
    el.setAttribute('role', 'status');
    el.innerHTML =
        '<div class="post-export-checklist__header">' +
            '<i class="fas fa-check-circle"></i> CSV copiado al portapapeles' +
        '</div>' +
        '<div class="post-export-checklist__body">' +
            '<p class="post-export-checklist__subtitle">Pasos siguientes:</p>' +
            '<ol class="post-export-checklist__steps">' +
                '<li>Pega en la hoja <strong>' + hojaExcel + '</strong> de la plantilla de salida (' + ancho + ' columnas)</li>' +
                '<li>Guarda el archivo Excel</li>' +
                '<li>Recarga la BD en la app si otros profesionales han a\u00f1adido datos</li>' +
            '</ol>' +
        '</div>' +
        '<button type="button" class="post-export-checklist__dismiss">Entendido <i class="fas fa-check"></i></button>';
    document.body.appendChild(el);
    var dismiss = function() {
        el.style.animation = 'slideOut 0.3s ease';
        setTimeout(function() { el.remove(); }, 300);
    };
    el.querySelector('.post-export-checklist__dismiss').addEventListener('click', dismiss);
    setTimeout(dismiss, 15000);
}

// Exponer funciones al namespace global HubTools

if (typeof HubTools !== 'undefined') {

    HubTools.export.generarFilaCSV_EspA_PrimeraVisita = generarFilaCSV_EspA_PrimeraVisita;

    HubTools.export.generarFilaCSV_APs_PrimeraVisita = generarFilaCSV_APs_PrimeraVisita;

    HubTools.export.generarFilaCSV_EspA_Seguimiento = generarFilaCSV_EspA_Seguimiento;

    HubTools.export.generarFilaCSV_APs_Seguimiento = generarFilaCSV_APs_Seguimiento;

    HubTools.export.generarFilaCSV_AR_PrimeraVisita = generarFilaCSV_AR_PrimeraVisita;

    HubTools.export.generarFilaCSV_AR_Seguimiento = generarFilaCSV_AR_Seguimiento;

    HubTools.export.generarFilaCSV_LES_PrimeraVisita = generarFilaCSV_LES_PrimeraVisita;

    HubTools.export.generarFilaCSV_LES_Seguimiento = generarFilaCSV_LES_Seguimiento;

    HubTools.export.generarFilaCSV_SJOGREN_PrimeraVisita = generarFilaCSV_SJOGREN_PrimeraVisita;

    HubTools.export.generarFilaCSV_SJOGREN_Seguimiento = generarFilaCSV_SJOGREN_Seguimiento;

    HubTools.export.exportarYCopiarCSV = exportarYCopiarCSV;

    HubTools.export.exportarAct497 = exportarAct497;

    HubTools.export.mostrarChecklistPostExport = mostrarChecklistPostExport;

    HubTools.export.exportarTXT = exportarTXT;

    HubTools.export.generarNotaClinica = generarNotaClinica;

    HubTools.export.exportCohortToCSV = exportCohortToCSV;

    HubTools.export.EXTRA_EXPORT_HEADERS = EXTRA_EXPORT_HEADERS;
    HubTools.export.LEGACY_EXTENSION_HEADERS_221_321 = LEGACY_EXTENSION_HEADERS_221_321;
    HubTools.export.COMMON_V2_HEADERS = COMMON_V2_HEADERS;
    HubTools.export.LES_V2_HEADERS = LES_V2_HEADERS;
    HubTools.export.SJOGREN_V2_HEADERS = SJOGREN_V2_HEADERS;
    HubTools.export.APS_DAPSA_V2_HEADERS = APS_DAPSA_V2_HEADERS;
    HubTools.export.PAUTA_V2_HEADERS = PAUTA_V2_HEADERS;
    HubTools.export.MDA_RESEARCH_V2_HEADERS = MDA_RESEARCH_V2_HEADERS;
    HubTools.export.CAPTURA_2C_HEADERS = CAPTURA_2C_HEADERS;
    HubTools.export.FINAL_V2_EXPORT_HEADERS = FINAL_V2_EXPORT_HEADERS;
    HubTools.export.FINAL_V2_EXPORT_COLUMN_COUNT = FINAL_V2_EXPORT_COLUMN_COUNT;
    HubTools.export.validateExportRowLength = validateExportRowLength;

    HubTools.export.copyProfessionalsListToClipboard = function(professionalsData) {
        const headers = ['Nombre_Completo', 'Cargo'];
        let csvString = headers.join(',') + '\n';

        professionalsData.forEach(prof => {
            const row = [`"${prof.Nombre_Completo || ''}"`, `"${prof.cargo || ''}"`];
            csvString += row.join(',') + '\n';
        });

        navigator.clipboard.writeText(csvString).then(() => {
            HubTools.utils.mostrarNotificacion('¡Copiado al portapapeles! Pega en Excel.', 'success');
        }).catch(err => {
            console.error('Error al copiar al portapapeles:', err);
            HubTools.utils.mostrarNotificacion('Error al copiar la lista de profesionales.', 'error');
        });
    };

    console.log('✅ Módulo exportManager cargado');

} else {

    console.error('❌ Error: HubTools namespace no encontrado. Asegúrate de cargar hubTools.js primero.');

}
