// REU-09.2A. Lectura de los campos propios de LES y Sjögren en sus controles.
// Cabecera y analítica común conservan la responsabilidad de ANA, FR y muestras.
(function () {
    'use strict';

    const les = {
        dosisPrednisona: 'Dosis_Prednisona', broteActual: 'Brote_Actual', tipoBrote: 'Tipo_Brote',
        actividadGlobalMedico: 'Actividad_Global_Medico', actividadGlobalPaciente: 'Actividad_Global_Paciente',
        lesCutaneo: 'LES_Cutaneo', lesArticular: 'LES_Articular', lesRenal: 'LES_Renal',
        lesNeurologico: 'LES_Neurologico', lesHematologico: 'LES_Hematologico', lesSeroso: 'LES_Seroso',
        lesCardiopulmonar: 'LES_Cardiopulmonar', lesVascular: 'LES_Vascular',
        lesOcular: 'LES_Ocular', lesOtros: 'LES_Otros',
        lesManifestacionesDescripcion: 'LES_Manifestaciones_Descripcion',
        antiDnaLes: 'Anti_DNA', antiSmLes: 'Anti_Sm', antiRoLes: 'Anti_Ro', antiLaLes: 'Anti_La',
        complementoC3: 'C3', complementoC4: 'C4',
        evaDolorLes: 'EVA_Dolor_LES', evaFatigaLes: 'EVA_Fatiga_LES', evaGlobalLes: 'EVA_Global_LES',
        calidadVidaComentarioLes: 'Calidad_Vida_Comentario_LES'
    };

    const sjogren = {
        esspriSequedad: 'ESSPRI_Sequedad', esspriFatiga: 'ESSPRI_Fatiga', esspriDolor: 'ESSPRI_Dolor',
        evaSequedadOral: 'EVA_Sequedad_Oral', evaSequedadOcular: 'EVA_Sequedad_Ocular',
        evaFatigaSjogren: 'EVA_Fatiga_Sjogren', evaDolorSjogren: 'EVA_Dolor_Sjogren',
        evaGlobalSjogren: 'EVA_Global_Sjogren',
        sjogrenOcular: 'Sjogren_Ocular_Man', sjogrenOral: 'Sjogren_Oral_Man',
        sjogrenGlandular: 'Sjogren_Glandular', sjogrenArticular: 'Sjogren_Articular_Man',
        sjogrenCutaneo: 'Sjogren_Cutaneo', sjogrenPulmonar: 'Sjogren_Pulmonar',
        sjogrenRenal: 'Sjogren_Renal', sjogrenNeurologico: 'Sjogren_Neurologico',
        sjogrenHematologico: 'Sjogren_Hematologico', sjogrenLinfomaRiesgo: 'Sjogren_Linfoma_Riesgo',
        sjogrenManifestacionesDescripcion: 'Sjogren_Manifestaciones_Descripcion',
        antiRoSjogren: 'Anti_Ro_Sjogren', antiLaSjogren: 'Anti_La_Sjogren',
        complementoC3Sjogren: 'C3_Sjogren', complementoC4Sjogren: 'C4_Sjogren',
        crioglobulinasSjogren: 'Crioglobulinas', proteinogramaSjogren: 'Proteinograma',
        biopsiaGlandulaSalival: 'Biopsia_Glandula_Salival', testSchirmer: 'Test_Schirmer',
        tincionOcular: 'Tincion_Ocular', flujoSalival: 'Flujo_Salival', ecografiaGlandular: 'Ecografia_Glandular',
        tratSintomaticoSequedad: 'Trat_Sintomatico_Sequedad', tratSintomaticoSequedadDosis: 'Trat_Sintomatico_Sequedad_Dosis',
        tratInmunomodulador: 'Trat_Inmunomodulador', tratInmunomoduladorDosis: 'Trat_Inmunomodulador_Dosis'
    };

    HubTools.consultaEscalas = function (fila, dx, { poner, marcar, dato }) {
        if (dx !== 'les' && dx !== 'sjogren') return;
        const valor = clave => dato(fila[clave]) ? fila[clave] : '';
        for (const [id, clave] of Object.entries(dx === 'les' ? les : sjogren)) {
            poner(id, valor(clave));
        }

        // Los dominios usan los mismos identificadores del recolector de formController.
        // Restaurar cobertura y resultados originales sin recalcular el acto retrospectivamente.
        const dominios = dx === 'les' ? SLICC_DOMAIN_IDS : ESSDAI_DOMAIN_IDS;
        for (const id of dominios) poner(id, valor(id));
        if (dx === 'les') {
            sincronizarBroteActual();
            for (const id of SLEDAI_2K_ITEM_IDS) {
                const estado = String(fila[id] ?? '').trim().toUpperCase();
                poner(id, estado === 'SI' || estado === 'NO' ? estado : '');
            }
            // Solo una respuesta negativa completa y un cero registrado acreditan «Sin actividad».
            const sinActividad = String(valor('SLEDAI_2K')) === '0' &&
                SLEDAI_2K_ITEM_IDS.every(id => fila[id] === 'NO');
            window.NexusBloqueNinguna.marcar('sledai', sinActividad);
            HubTools.scores.coberturaSDI(collectFieldsByIds(dominios, getValue));
            poner('sledai2kResult', valor('SLEDAI_2K'));
            poner('sliccAcrSdi', valor('SLICC_SDI'));
        } else {
            HubTools.scores.coberturaESSDAI(collectSjogrenTraceabilityFields());
            poner('esspriResult', valor('ESSPRI_Result'));
            poner('essdaiResult', valor('ESSDAI_Result'));
        }
    };
})();
