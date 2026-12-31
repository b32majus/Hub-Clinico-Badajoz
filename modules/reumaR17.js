// REU-R17 T1 · Contrato independiente. No inferir decisiones clínicas del transporte.
(function(root) {
    'use strict';
    const version = 'reuma-r17';
    const claves = { AR:'A', APS:'P', ESPA:'E', LES:'L', SJOGREN:'S' };
    const hojas = Object.freeze(Object.keys(claves));
    const identidad = ["ID_Paciente","Nombre_Paciente","Fecha_Nacimiento","Sexo","Fecha_Visita","Tipo_Visita","Profesional","Acto_ID","Acto_Anterior_ID","Diagnostico_Primario","Codigo_CIE10","Situacion_Diagnostica","Diagnostico_Secundario"];
    const generales = ['Medicacion_Lineas', 'Medicacion_Observaciones'];
    const previos = ["Familia","Farmaco","Principio","Dosis","Via","Pauta","Pauta_Otro","Motivo"];
    const receta = ["Familia","Prescrito_Farmaco","Prescrito_Principio","Prescrito_Registro","Prescrito_Dosis","Prescrito_Via","Prescrito_Pauta","Prescrito_Pauta_Otro","Prescrito_Induccion","Decision","Adherencia","Motivo","Efectos_Adversos","Detalle_Efectos","Solicitud_FH","Episodio_ID","Fecha_Efectiva","Duracion_Cantidad","Duracion_Unidad","Fin_Previsto"];
    // Un grupo por combinación de patologías. El orden de los grupos fija el pegado.
    const grupos = [
        ['APELS', `AF_EII AF_Espondiloartritis AF_Psoriasis AF_Uveitis Acto_Anterior_ID Acto_ID
            Codigo_CIE10 Colesterol_Total Comentarios_Adicionales Comorbilidad_DLP Comorbilidad_DM
            Comorbilidad_ECV Comorbilidad_Esteatosis Comorbilidad_Gastritis Comorbilidad_HTA
            Comorbilidad_Hidradenitis Comorbilidad_Obesidad Comorbilidad_Osteoporosis Creatinina
            Diagnostico_Primario Diagnostico_Secundario Dolor_Nocturno
            Dolor_Periferico_Descripcion EVA_Dolor EVA_Fatiga EVA_Global
            Estado_Prebiologico_Analitica Estado_Prebiologico_Medicina_Preventiva
            ExtraArticular_Digestiva ExtraArticular_Psoriasis ExtraArticular_Uveitis
            Fecha_Nacimiento Fecha_Proxima_Revision Fecha_Visita Filtrado Hallazgos_Piel_Ojos
            Hallazgos_RMN Hallazgos_Radiografia Hemoglobina Hemograma_Anemia Hemograma_Leucopenia
            Hemograma_Linfopenia Hemograma_Otras Hemograma_Sin_hallazgos Hemograma_Trombocitopenia
            ID_Paciente IMC Inicio_Sintomas Leucocitos Medicacion_Lineas Medicacion_Observaciones
            NAD_Total NAD_codo_derecho NAD_codo_izquierdo NAD_hombro_derecho NAD_hombro_izquierdo
            NAD_ifp1_derecha NAD_ifp1_izquierda NAD_ifp2_derecha NAD_ifp2_izquierda
            NAD_ifp3_derecha NAD_ifp3_izquierda NAD_ifp4_derecha NAD_ifp4_izquierda
            NAD_ifp5_derecha NAD_ifp5_izquierda NAD_mcf1_derecha NAD_mcf1_izquierda
            NAD_mcf2_derecha NAD_mcf2_izquierda NAD_mcf3_derecha NAD_mcf3_izquierda
            NAD_mcf4_derecha NAD_mcf4_izquierda NAD_mcf5_derecha NAD_mcf5_izquierda
            NAD_muneca_derecha NAD_muneca_izquierda NAD_rodilla_derecha NAD_rodilla_izquierda
            NAT_Total NAT_codo_derecho NAT_codo_izquierdo NAT_hombro_derecho NAT_hombro_izquierdo
            NAT_ifp1_derecha NAT_ifp1_izquierda NAT_ifp2_derecha NAT_ifp2_izquierda
            NAT_ifp3_derecha NAT_ifp3_izquierda NAT_ifp4_derecha NAT_ifp4_izquierda
            NAT_ifp5_derecha NAT_ifp5_izquierda NAT_mcf1_derecha NAT_mcf1_izquierda
            NAT_mcf2_derecha NAT_mcf2_izquierda NAT_mcf3_derecha NAT_mcf3_izquierda
            NAT_mcf4_derecha NAT_mcf4_izquierda NAT_mcf5_derecha NAT_mcf5_izquierda
            NAT_muneca_derecha NAT_muneca_izquierda NAT_rodilla_derecha NAT_rodilla_izquierda
            Nombre_Paciente Observaciones_Prebiologico Orina_Fecha Orina_ID Otras_Exploraciones
            Otros_Hallazgos_Analitica PCR PCR_Unidad Peso Plaquetas Profesional
            Rigidez_Matutina_Min Sangre_Fecha Sangre_ID Sedimento_Cilindros Sedimento_Hematuria
            Sedimento_Leucocituria Sedimento_No_realizado Sedimento_Otros Sedimento_Sin_hallazgos
            Sexo Sin_Cambios_Comorbilidades Sin_Cambios_Manifestaciones Situacion_Diagnostica TA
            TB_IGRA TB_IGRA_Profilaxis TB_Mantoux TB_Mantoux_Profilaxis Talla Tipo_Visita
            Toxico_Alcohol Toxico_Alcohol_Desc Toxico_Drogas Toxico_Drogas_Desc Toxico_Tabaco
            Toxico_Tabaco_Desc Trigliceridos VHB_Resumen VHC_AntiVHC VIH_Cribado VSG`],
        ['ALS', `ANA`],
        ['APS', `FR`],
        ['AP', `APCC HAQ_Actividades HAQ_Agarrar HAQ_Alcanzar HAQ_Ayuda_Actividades HAQ_Ayuda_Alcanzar
            HAQ_Ayuda_Caminar HAQ_Ayuda_Comer HAQ_Ayuda_Higiene HAQ_Ayuda_Levantarse
            HAQ_Ayuda_Prension HAQ_Ayuda_Vestirse HAQ_Caminar HAQ_Comer HAQ_Higiene HAQ_Levantarse
            HAQ_Total HAQ_Vestirse MDHAQ_A MDHAQ_B MDHAQ_C MDHAQ_D MDHAQ_E MDHAQ_F MDHAQ_G MDHAQ_H
            MDHAQ_I MDHAQ_J RAPID3_Categoria RAPID3_Dolor RAPID3_Funcion RAPID3_Global
            RAPID3_Score`],
        ['PE', `Apofisalgia Codigo_Consulta Comentarios_Sacroiliacas DACT_dedo1_mano_derecha
            DACT_dedo1_mano_izquierda DACT_dedo1_pie_derecho DACT_dedo1_pie_izquierdo
            DACT_dedo2_mano_derecha DACT_dedo2_mano_izquierda DACT_dedo2_pie_derecho
            DACT_dedo2_pie_izquierdo DACT_dedo3_mano_derecha DACT_dedo3_mano_izquierda
            DACT_dedo3_pie_derecho DACT_dedo3_pie_izquierdo DACT_dedo4_mano_derecha
            DACT_dedo4_mano_izquierda DACT_dedo4_pie_derecho DACT_dedo4_pie_izquierdo
            DACT_dedo5_mano_derecha DACT_dedo5_mano_izquierda DACT_dedo5_pie_derecho
            DACT_dedo5_pie_izquierdo Dactilitis_Total Distancia_Intermaleolar Distancia_OP
            Distancia_TP Dolor_Axial Duracion_Rigidez Entesitis_Aquiles_Der Entesitis_Aquiles_Izq
            Entesitis_Epicondilo_Lat_Der Entesitis_Epicondilo_Lat_Izq Entesitis_Epicondilo_Med_Der
            Entesitis_Epicondilo_Med_Izq Entesitis_Fascia_Der Entesitis_Fascia_Izq
            Entesitis_Trocanter_Der Entesitis_Trocanter_Izq Expansion_Toracica Flexion_Cervical
            HLA_B27 Irradiacion_Nalgas Maniobras_Sacroiliacas Otras_Entesitis Rigidez_Matutina
            Rotacion_Cervical Schober`],
        ['A', `ACR_Articulaciones ACR_Duracion ACR_Reactantes ACR_Resultado_Texto ACR_Serologia
            ACR_Total CDAI_Result DAS28_CRP_Result DAS28_ESR_Result EVA_Medico
            Erosiones_Descripcion Erosiones_Radiologicas ExtraAR_Amiloidosis ExtraAR_Anemia
            ExtraAR_Compresion_Medular ExtraAR_Derrame_Pleural ExtraAR_Epiescleritis
            ExtraAR_Escleritis ExtraAR_Felty ExtraAR_Neuropatia ExtraAR_Nodulos_Pulmonares
            ExtraAR_Pericarditis ExtraAR_Pulmonar_NINE ExtraAR_Pulmonar_NIU ExtraAR_Queratitis
            ExtraAR_Vasculitis NAD28 NAT28 Nodulos_Localizacion Nodulos_Reumatoideos
            Rigidez_Matutina_AR SDAI_Result Sjogren_Ocular Sjogren_Oral`],
        ['E', `ASAS_Criterio_Comienzo_Insidioso ASAS_Criterio_Dolor_Nocturno
            ASAS_Criterio_Inicio_Antes_40 ASAS_Criterio_Mejoria_Ejercicio
            ASAS_Criterio_No_Mejoria_Reposo ASAS_Criterios_Cumplidos ASAS_Lumbalgia_3m
            ASAS_Resultado ASDAS_CRP_Result ASDAS_Dolor_Espalda ASDAS_Duracion_Rigidez
            ASDAS_ESR_Result BASDAI_P1 BASDAI_P2 BASDAI_P3 BASDAI_P4 BASDAI_P5
            BASDAI_P6 BASDAI_Result BASFI_P1 BASFI_P10 BASFI_P2 BASFI_P3 BASFI_P4 BASFI_P5
            BASFI_P6 BASFI_P7 BASFI_P8 BASFI_P9 BASFI_Result`],
        ['L', `ANA_LES Actividad_Global_Medico Actividad_Global_Paciente Anti_DNA Anti_La Anti_Ro
            Anti_Sm Brote_Actual C3 C4 Calidad_Vida_Comentario_LES Cociente_PC Cociente_PC_Unidad
            Dosis_Prednisona EVA_Dolor_LES EVA_Fatiga_LES EVA_Global_LES LES_Articular
            LES_Cardiopulmonar LES_Cutaneo LES_Hematologico LES_Manifestaciones_Descripcion
            LES_Neurologico LES_Ocular LES_Otros LES_Renal LES_Seroso LES_Vascular Proteinas_24h
            Proteinuria_Metodo SLEDAI_2K SLICC_SDI T3_LES_Atencion_Intervalo
            T3_LES_Brote_Intervalo T3_LES_Brotes_Previos T3_LES_Evolucion_Articular
            T3_LES_Evolucion_Cardiopulmonar T3_LES_Evolucion_Cutaneo T3_LES_Evolucion_Hematologico
            T3_LES_Evolucion_Intervalo T3_LES_Evolucion_Neurologico T3_LES_Evolucion_Ocular
            T3_LES_Evolucion_Otros T3_LES_Evolucion_Renal T3_LES_Evolucion_Seroso
            T3_LES_Evolucion_Vascular T3_LES_Fecha_Diagnostico T3_LES_Fecha_Ultimo_Brote
            T3_LES_Fin_Ultimo_Brote T3_LES_Historia_Articular T3_LES_Historia_Cardiopulmonar
            T3_LES_Historia_Cutaneo T3_LES_Historia_Hematologico T3_LES_Historia_Neurologico
            T3_LES_Historia_Ocular T3_LES_Historia_Otros T3_LES_Historia_Renal
            T3_LES_Historia_Seroso T3_LES_Historia_Vascular T3_LES_Inicio_Brote_Actual
            T3_LES_Numero_Brotes_Intervalo T3_LES_Organo_Brote_Articular
            T3_LES_Organo_Brote_Cardiopulmonar T3_LES_Organo_Brote_Cutaneo
            T3_LES_Organo_Brote_Hematologico T3_LES_Organo_Brote_Neurologico
            T3_LES_Organo_Brote_Ocular T3_LES_Organo_Brote_Otros T3_LES_Organo_Brote_Renal
            T3_LES_Organo_Brote_Seroso T3_LES_Organo_Brote_Vascular Tipo_Brote sledaiAlopecia
            sledaiArthritis sledaiCVA sledaiCranialNerveDisorder sledaiFever sledaiHematuria
            sledaiIncreasedDNABinding sledaiLeukopenia sledaiLowComplement sledaiLupusHeadache
            sledaiMucosalUlcers sledaiMyositis sledaiOrganicBrainSyndrome sledaiPericarditis
            sledaiPleurisy sledaiProteinuria sledaiPsychosis sledaiPyuria sledaiRash sledaiSeizure
            sledaiThrombocytopenia sledaiUrinaryCasts sledaiVasculitis sledaiVisualDisturbance
            sliccCardiovascular sliccEndocrineDiabetes sliccGastrointestinal sliccGonadal
            sliccMalignancy sliccMusculoskeletal sliccNeuropsychiatric sliccOcular
            sliccPeripheralVascular sliccPulmonary sliccRenal sliccSkin`],
        ['P', `BSA_Percentage CASPAR_Dactilitis CASPAR_Distrofia_Ungueal CASPAR_FR_Negativo
            CASPAR_Formacion_Osea_Yuxtaarticular CASPAR_Historia_Familiar_Psoriasis
            CASPAR_Historia_Personal_Psoriasis CASPAR_Psoriasis_Actual CASPAR_Puntuacion
            CASPAR_Resultado Clinica_Axial_Presente Comorbilidad_Gota DAPSA_Categoria
            DAPSA_NAD68 DAPSA_NAT66 DAPSA_PCR
            DAPSA_Result Inicio_Psoriasis LEI_Aquiles_Der LEI_Aquiles_Izq LEI_Epicondilo_Lat_Der
            LEI_Epicondilo_Lat_Izq LEI_Epicondilo_Med_Der LEI_Epicondilo_Med_Izq LEI_Score
            MDA_Criterios_Cumplidos MDA_Cumple MDA_Dolor MDA_Entesitis MDA_Global MDA_HAQ MDA_NAD
            MDA_NAT MDA_PASI PASI_Score Psoriasis_Cuero_Cabelludo Psoriasis_Descripcion
            Psoriasis_Extensora Psoriasis_Fototerapia_1 Psoriasis_Fototerapia_2
            Psoriasis_Fototerapia_3 Psoriasis_Fototerapia_Dosis_1 Psoriasis_Fototerapia_Dosis_2
            Psoriasis_Fototerapia_Dosis_3 Psoriasis_Palmoplantar Psoriasis_Pliegues
            Psoriasis_Sistemico_1 Psoriasis_Sistemico_2 Psoriasis_Sistemico_3
            Psoriasis_Sistemico_Dosis_1 Psoriasis_Sistemico_Dosis_2 Psoriasis_Sistemico_Dosis_3
            Psoriasis_Topico_1 Psoriasis_Topico_2 Psoriasis_Topico_3 Psoriasis_Topico_Dosis_1
            Psoriasis_Topico_Dosis_2 Psoriasis_Topico_Dosis_3 Psoriasis_Ungueal`],
        ['S', `ANA_Sjogren Anti_La_Sjogren Anti_Ro_Sjogren Biopsia_Glandula_Salival C3_Sjogren
            C4_Sjogren Crioglobulinas ESSDAI_Result ESSPRI_Dolor ESSPRI_Fatiga ESSPRI_Result
            ESSPRI_Sequedad EVA_Dolor_Sjogren EVA_Fatiga_Sjogren EVA_Global_Sjogren
            EVA_Sequedad_Ocular EVA_Sequedad_Oral Ecografia_Glandular FR_Sjogren Flujo_Salival
            Proteinograma Sjogren_Articular_Man Sjogren_Cutaneo Sjogren_Glandular
            Sjogren_Hematologico Sjogren_Linfoma_Riesgo Sjogren_Manifestaciones_Descripcion
            Sjogren_Neurologico Sjogren_Ocular_Man Sjogren_Oral_Man Sjogren_Pulmonar Sjogren_Renal
            T3_SJ_Actuacion T3_SJ_Cambios_Oculares T3_SJ_Cambios_Orales T3_SJ_Cambios_Sistemicos
            T3_SJ_Coordinacion_Oftalmologia T3_SJ_Coordinacion_Salud_Oral T3_SJ_Cuidados_Oculares
            T3_SJ_Cuidados_Orales T3_SJ_Schirmer_OD_Estado T3_SJ_Schirmer_OD_Fecha
            T3_SJ_Schirmer_OD_Metodo T3_SJ_Schirmer_OD_Resultado T3_SJ_Schirmer_OD_Unidad
            T3_SJ_Schirmer_OI_Estado T3_SJ_Schirmer_OI_Fecha T3_SJ_Schirmer_OI_Metodo
            T3_SJ_Schirmer_OI_Resultado T3_SJ_Schirmer_OI_Unidad T3_SJ_Sintomas_Oculares
            T3_SJ_Sintomas_Orales T3_SJ_Tincion_OD_Estado T3_SJ_Tincion_OD_Fecha
            T3_SJ_Tincion_OD_Metodo T3_SJ_Tincion_OD_Resultado T3_SJ_Tincion_OD_Unidad
            T3_SJ_Tincion_OI_Estado T3_SJ_Tincion_OI_Fecha T3_SJ_Tincion_OI_Metodo
            T3_SJ_Tincion_OI_Resultado T3_SJ_Tincion_OI_Unidad Test_Schirmer Tincion_Ocular
            essdaiArticular essdaiBiological essdaiCentralNervousSystem essdaiConstitutional
            essdaiCutaneous essdaiGlandular essdaiHematological essdaiLymphadenopathy
            essdaiMuscular essdaiPeripheralNervousSystem essdaiPulmonary essdaiRenal`]
    ];
    // ART-03. Las 28 posiciones iniciales no cambian. Las caderas solo cuentan en NAD.
    const art03Extra = Object.freeze([
        'atm','ec','ac','cadera','tobillo','mediotarsiana',
        'ifd2','ifd3','ifd4','ifd5','mtf1','mtf2','mtf3','mtf4','mtf5',
        'ifpie1','ifpie2','ifpie3','ifpie4','ifpie5'
    ].flatMap(zona => (zona === 'tobillo' ? ['derecho','izquierdo'] : ['derecha','izquierda'])
        .map(lado => zona + '-' + lado)));
    const art03Columnas = Object.freeze(['NAD','NAT'].flatMap(modo => art03Extra
        .filter(id => modo === 'NAD' || !id.startsWith('cadera-'))
        .map(id => modo + '_' + id.replace(/-/g,'_'))));

    function esquema(hoja) {
        const nombres = [...identidad];
        for (const [aplica, lista] of grupos) {
            if (aplica.includes(claves[hoja])) {
                nombres.push(...lista.split(/\s+/).filter(c => !identidad.includes(c) && !generales.includes(c)));
            }
        }
        for (let i=1;i<=9;i++) for (const campo of previos) nombres.push('Previo_'+i+'_'+campo);
        nombres.push(...generales);
        const sufijos = hoja==='SJOGREN' ? [...receta,'Finalidad'] : receta;
        for (let i=1;i<=18;i++) for (const campo of sufijos) nombres.push('Med_'+i+'_'+campo);
        if (hoja==='APS') nombres.push(...art03Columnas);
        if (new Set(nombres).size!==nombres.length) throw Error('Duplicidad en diccionario '+hoja);
        return Object.freeze(nombres);
    }
    const cabeceras = Object.freeze(Object.fromEntries(hojas.map(h=>[h, esquema(h)])));

    const esFecha = /(?:^|_)Fecha(?:_|$)|_Fin_Previsto$/;
    function fechaCivil(X, sistema1904, valor) {
        if (valor instanceof Date && Number.isFinite(valor.getTime())) {
            return [valor.getFullYear(), valor.getMonth() + 1, valor.getDate()]
                .map((n, i) => String(n).padStart(i ? 2 : 4, '0')).join('-');
        }
        if (typeof valor !== 'number') return valor; // Mantener la precisión de las fechas parciales.
        if (!Number.isInteger(valor) || (!sistema1904 && (valor === 0 || valor === 60))) return null;
        const d = X.SSF.parse_date_code(valor, { date1904: sistema1904 });
        return d && d.d ? [d.y, d.m, d.d].map((n, i) => String(n).padStart(i ? 2 : 4, '0')).join('-') : null;
    }
    // Leer con SheetJS en modo disperso y con cellFormula activo (valores por defecto).
    // El orden físico puede variar en lectura. Para pegar se necesita el canónico.
    function inspeccionar(X, libro, { disperso = false } = {}) {
        const filas = {}, orden = {}, canonico = {};
        const sistema1904 = libro?.Workbook?.WBProps?.date1904 === true;
        for (const hoja of hojas) {
            const ws = libro?.Sheets?.[hoja];
            const fallo = detalle => ({ error: 'R17 · ' + hoja + ' · ' + detalle });
            if (!ws || !ws['!ref']) return fallo('Falta la hoja o su cabecera.');
            // SheetJS 0.20 guarda las filas densas en !data. También admitir el worker anterior en caché.
            const densas = Array.isArray(ws) ? ws : ws['!data'];
            const campos = cabeceras[hoja];
            const admitidos = new Set(campos);
            const vistos = new Set();
            const nombres = [];
            for (let c = 0; c < campos.length; c++) {
                const ref = X.utils.encode_cell({ r: 0, c });
                const celda = densas ? densas[0]?.[c] : ws[ref];
                if (!celda || celda.f != null || celda.F != null || celda.t === 'e' || !admitidos.has(celda.v))
                    return fallo('Cabecera ausente o incorrecta en ' + ref + '.');
                if (vistos.has(celda.v)) return fallo('Cabecera duplicada en ' + ref + '.');
                vistos.add(celda.v);
                nombres.push(celda.v);
            }
            orden[hoja] = nombres;
            canonico[hoja] = campos.every((campo, i) => campo === nombres[i]);
            // Iterar solo celdas reales evita recorrer filas vacías por formato de Excel.
            const porFila = new Map();
            function* celdas() {
                if (densas) {
                    for (let r = 0; r < densas.length; r++) {
                        const fila = densas[r];
                        if (!fila) continue;
                        for (const col of Object.keys(fila)) yield [r, Number(col), fila[col]];
                        densas[r] = null; // Solo para lectura densa, en el worker dedicado.
                    }
                } else {
                    for (const ref of Object.keys(ws)) {
                        if (!/^[A-Z]+[1-9]\d*$/.test(ref)) continue;
                        const { r, c } = X.utils.decode_cell(ref);
                        yield [r, c, ws[ref]];
                    }
                }
            }
            for (const [r, c, celda] of celdas()) {
                if (celda.f != null || celda.F != null || celda.t === 'e')
                    return fallo('Fórmula o error de Excel en ' + X.utils.encode_cell({r,c}) + '.');
                if (celda.v == null || celda.v === '') continue;
                if (c >= campos.length) return fallo('Columna adicional en ' + X.utils.encode_cell({r,c}) + '.');
                if (r === 0) continue;
                const campo = nombres[c];
                const valor = esFecha.test(campo) ? fechaCivil(X, sistema1904, celda.v) : celda.v;
                if (valor == null || typeof valor === 'object') return fallo('Dato inválido en ' + X.utils.encode_cell({r,c}) + '.');
                if (!porFila.has(r)) porFila.set(r, {});
                porFila.get(r)[campo] = valor;
            }
            filas[hoja] = [];
            for (const r of [...porFila.keys()].sort((a, b) => a - b)) {
                const datos = porFila.get(r);
                if (typeof datos.ID_Paciente !== 'string' || !datos.ID_Paciente.trim())
                    return fallo('El CIP debe ser texto no vacío en la fila ' + (r + 1) + '.');
                if (disperso) { filas[hoja].push(datos); continue; }
                const fila = {};
                for (const campo of campos) fila[campo] = datos[campo] ?? '';
                filas[hoja].push(fila);
            }
        }
        return { filas, orden, canonico };
    }

    // El TSV mantiene los identificadores literales. Al pegar en Excel,
    // las columnas de identificadores deben tener formato Texto.
    function exportar(hoja, datos) {
        if (!hojas.includes(hoja)) throw new Error('Hoja R17 desconocida.');
        if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
            throw new Error('Se esperaba una fila de datos R17.');
        }
        const campos = cabeceras[hoja];
        const permitidos = new Set(campos);
        for (const [clave, valor] of Object.entries(datos)) {
            if (!permitidos.has(clave) && valor != null && valor !== '') {
                throw new Error('Columna ajena a ' + hoja + ': ' + clave);
            }
        }
        if (!Object.prototype.hasOwnProperty.call(datos, 'ID_Paciente') ||
            typeof datos.ID_Paciente !== 'string' || !datos.ID_Paciente.trim()) {
            throw new Error('ID_Paciente requiere un CIP en texto.');
        }
        return campos.map(campo => {
            const valor = Object.prototype.hasOwnProperty.call(datos, campo) ? datos[campo] : null;
            if (valor == null || valor === '') return '';
            if (Number.isFinite(valor) && !campo.endsWith('_ID')) return String(valor);
            if (typeof valor !== 'string') throw new Error('Valor no válido en ' + campo);
            // No reescribir texto clínico ni permitir que el pegado separe filas o ejecute fórmulas.
            if (/[\u0000-\u001f\u007f\u2028\u2029]/.test(valor) || /^\s*"/.test(valor)) {
                throw new Error('Formato incompatible con el pegado TSV en ' + campo);
            }
            if (/^\s*[=+@-]/.test(valor) && !/^[+-]\d+(?:[.,]\d+)?$/.test(valor)) {
                throw new Error('Posible fórmula en ' + campo);
            }
            return valor;
        }).join('\t');
    }

    function crearLibro(X) {
        const libro = X.utils.book_new();
        for (const hoja of hojas) {
            const campos = cabeceras[hoja];
            const ws = X.utils.aoa_to_sheet([campos]);
            ws['!cols'] = campos.map(nombre => ({ wch: Math.max(16, nombre.length + 3) }));
            X.utils.book_append_sheet(libro, ws, hoja);
        }
        return libro;
    }

    // Para el pegado sobre un libro cargado se exige la secuencia exacta de destino.
    function paraPegado(perfil, hoja, datos) {
        if (!perfil?.canonico?.[hoja] || !hojas.includes(hoja))
            throw Error('Revisa el orden de las columnas antes de pegar en '+hoja+'.');
        return exportar(hoja, datos);
    }
    const api = Object.freeze({version, hojas, cabeceras, art03Extra, art03Columnas, crearLibro, inspeccionar, esFecha, fechaCivil, exportar, paraPegado});
    if (typeof module!=='undefined' && module.exports) module.exports=api;
    else (root.HubTools ||= {}).reumaR17=api;
})(globalThis);
