// REU-09.2A · Relectura de la exploración original. Solo consume la fila del acto.
// Los resultados guardados prevalecen sobre los valores iniciales de la pantalla.
(function () {
    'use strict';

    function si(v) { return String(v ?? '').trim().toUpperCase() === 'SI'; }

    function restaurarArticulaciones(fila, api, dx) {
        const completo = dx === 'aps' && window.R17Historia?.activa();
        const nad = completo ? 'DAPSA_NAD68' : 'NAD_Total';
        const nat = completo ? 'DAPSA_NAT66' : 'NAT_Total';
        const h = HubTools.homunculus;
        const regiones = (ids, prefijo) => ids.filter(id =>
            si(fila[prefijo + id.replace(/^dactilitis-/, '').replace(/-/g, '_')]));
        h.setHomunculusData({
            nadNegativo: String(fila[nad]) === '0',
            natNegativo: String(fila[nat]) === '0',
            nad: regiones(h.ARTICULATIONS, 'NAD_'),
            nat: regiones(h.ARTICULATIONS, 'NAT_'),
            dactilitis: regiones(h.DACTILITIS, 'DACT_')
        });
        // El SVG inicializa sus recuentos en 0. No mostrar un cero por ausencia.
        for (const [id, columna] of [['nadScore',nad], ['natScore',nat], ['dactilitisScore','Dactilitis_Total']]) {
            document.getElementById(id).textContent = api.dato(fila[columna]) ? fila[columna] : '—';
        }
    }

    function nombreColumna(prefijo, clave) {
        return prefijo + clave.split('-').map(t => t[0].toUpperCase() + t.slice(1)).join('_');
    }

    function bloqueCasillas(fila, bloque, selector, columna) {
        const respuestas = Array.from(document.querySelectorAll('[data-nx-bloque="' + bloque + '"] ' + selector), el => {
            const valor = String(fila[columna(el)] ?? '').trim().toUpperCase();
            el.checked = si(valor);
            return valor;
        });
        // El exportador deja vacío el grupo no explorado. Solo el bloque completo
        // de negativos explícitos corresponde a la selección «Ninguna».
        if (respuestas.length && respuestas.every(v => v === 'NO')) window.NexusBloqueNinguna.marcar(bloque, true);
    }

    function cuestionarios(fila, api) {
        const categorias = ['Vestirse', 'Levantarse', 'Comer', 'Caminar', 'Higiene', 'Alcanzar', 'Agarrar', 'Actividades'];
        categorias.forEach((nombre, i) => {
            const selector = '[data-category="' + (i + 1) + '"]';
            const puntuacion = fila['HAQ_' + nombre];
            const control = document.querySelector('.haq-score' + selector);
            if (control) control.value = api.dato(puntuacion) ? String(puntuacion) : '';
            const ayuda = document.querySelector('.haq-aid' + selector);
            if (ayuda) ayuda.checked = si(fila['HAQ_Ayuda_' + (nombre === 'Agarrar' ? 'Prension' : nombre)]);
        });
        api.poner('haqTotal', fila.HAQ_Total);

        const mdhaq = window.NexusCuestionarios.mdhaq;
        const respuestas = mdhaq.items.map(({ item }, i) => {
            const score = fila['MDHAQ_' + item.toUpperCase()];
            api.poner(mdhaq.ids[i], score);
            return { item, score };
        });
        // FN Raw no viaja como celda independiente. La regla común exige las diez respuestas.
        const raw = mdhaq.fnRaw(respuestas);
        const rapid = { rapid3FnRaw: raw, rapid3Funcion: fila.RAPID3_Funcion, rapid3Dolor: fila.RAPID3_Dolor,
            rapid3Global: fila.RAPID3_Global, rapid3Total: fila.RAPID3_Score, rapid3Categoria: fila.RAPID3_Categoria };
        for (const [id, valor] of Object.entries(rapid)) {
            document.getElementById(id).textContent = api.dato(valor) ? valor : '—';
        }
    }

    function criterios(selector, columnas, fila) {
        document.querySelectorAll(selector).forEach((el, i) => {
            el.checked = si(fila[columnas[i]]);
        });
    }

    function reponerResultados(mapa, fila) {
        for (const [id, clave] of Object.entries(mapa)) {
            const destino = document.getElementById(id);
            if (destino) destino.textContent = fila[clave] ?? '';
        }
    }

    HubTools.consultaClinica = function (fila, dx, api) {
        restaurarArticulaciones(fila, api, dx);
        api.marcar('dolorNocturno', fila.Dolor_Nocturno);
        if (!['ar', 'aps', 'espa'].includes(dx)) return;
        const campos = mapa => {
            for (const [id, clave] of Object.entries(mapa)) api.poner(id, fila[clave]);
        };
        if (dx !== 'espa') cuestionarios(fila, api);
        if (dx !== 'ar' || (!window.R17Historia?.activa() && api.seguimiento)) {
            bloqueCasillas(fila, 'entesitis', 'input[name="entesitis"]', el => nombreColumna('Entesitis_', el.value));
            api.poner('otrasEntesitis', fila.Otras_Entesitis);
        }
        const espejo = { ar: 'das28', aps: 'dapsa', espa: 'asdas' }[dx];
        const unidad = api.dato(fila.PCR_Unidad) ? fila.PCR_Unidad : 'unidad no informada';
        api.poner(espejo + 'PcrUnitMirror', '(' + unidad + ')');

        // adaptarFormulario programa los tres inicializadores con retardo. Son
        // idempotentes: resolver el de la patología antes de escribir los resultados.
        if (dx === 'ar') {
            campos({
                das28NAD:'NAD28', das28NAT:'NAT28', das28PCR:'PCR', das28EVA:'EVA_Global', das28VSG:'VSG',
                das28CrpResult:'DAS28_CRP_Result', das28EsrResult:'DAS28_ESR_Result', cdaiResult:'CDAI_Result',
                sdaiResult:'SDAI_Result', evaMedico:'EVA_Medico', acrArticulaciones:'ACR_Articulaciones',
                acrSerologia:'ACR_Serologia', acrReactantes:'ACR_Reactantes', acrDuracion:'ACR_Duracion'
            });
            const sufijo = api.seguimiento ? 'Seg' : '';
            api.poner('rigidezMatutinaAR' + sufijo, fila.Rigidez_Matutina_AR);
            api.poner('nodulosLocalizacionTexto' + sufijo, fila.Nodulos_Localizacion);
            api.poner('erosionesDescripcionTexto' + sufijo, fila.Erosiones_Descripcion);
            api.marcar('nodulosReumatoideos' + sufijo, fila.Nodulos_Reumatoideos);
            api.marcar('erosionesRadiologicas' + sufijo, fila.Erosiones_Radiologicas);
            api.marcar('sequedadOcular' + sufijo, fila.Sjogren_Ocular);
            api.marcar('sequedadOral' + sufijo, fila.Sjogren_Oral);
            if (si(fila.Nodulos_Reumatoideos) || api.dato(fila.Nodulos_Localizacion)) HubTools.form.showElement('nodulosLocalizacion' + sufijo);
            if (si(fila.Erosiones_Radiologicas) || api.dato(fila.Erosiones_Descripcion)) HubTools.form.showElement('erosionesDescripcion' + sufijo);
            bloqueCasillas(fila, 'extraArticularAR', 'input[data-tipo]', el => HubTools.form.columnasAntecedentes.extraArticularAR[el.dataset.tipo]);
            if (api.seguimiento) return;
            initializeACREULAR();
            reponerResultados({ puntuacionACREULAR:'ACR_Total', resultadoACREULAR:'ACR_Resultado_Texto' }, fila);
        } else if (dx === 'espa') {
            for (let n = 1; n <= 6; n++) api.poner('basdaiP' + n, fila['BASDAI_P' + n]);
            for (let n = 1; n <= 10; n++) api.poner('basfiP' + n, fila['BASFI_P' + n]);
            campos({
                basdaiResult:'BASDAI_Result', basfiResult:'BASFI_Result', asdasDolorEspalda:'ASDAS_Dolor_Espalda',
                asdasDuracionRigidez:'ASDAS_Duracion_Rigidez', asdasEvaGlobal:window.R17Historia?.activa()?'EVA_Global':'ASDAS_EVA_Global',
                asdasCrpResult:'ASDAS_CRP_Result', asdasEsrResult:'ASDAS_ESR_Result', asdasNAD:'NAD_Total',
                asdasNAT:'NAT_Total', asdasPCR:'PCR', asdasVSG:'VSG'
            });
            if (api.seguimiento) return;
            api.marcar('lumbalgia3meses', fila.ASAS_Lumbalgia_3m);
            criterios('.criterio-asas', ['ASAS_Criterio_Inicio_Antes_40','ASAS_Criterio_Comienzo_Insidioso',
                'ASAS_Criterio_Mejoria_Ejercicio','ASAS_Criterio_No_Mejoria_Reposo','ASAS_Criterio_Dolor_Nocturno'], fila);
            initializeASAS();
            if (si(fila.ASAS_Lumbalgia_3m)) document.getElementById('lumbalgia3meses').dispatchEvent(new Event('change'));
            reponerResultados({ numCriteriosASAS:'ASAS_Criterios_Cumplidos', resultadoASAS:'ASAS_Resultado' }, fila);
        } else {
            if (api.seguimiento) {
                campos({ descripcionPsoriasis:'Psoriasis_Descripcion', leiTotal:'LEI_Score' });
                // El exportador conserva la cabecera histórica Epicondilo_Med para el cóndilo medial.
                bloqueCasillas(fila, 'lei', '.lei-point', el => nombreColumna('LEI_', el.dataset.site.replace(/^condilo-/, 'epicondilo-')));
            } else {
                criterios('.criterio-caspar', ['CASPAR_Psoriasis_Actual','CASPAR_Historia_Personal_Psoriasis',
                    'CASPAR_Historia_Familiar_Psoriasis','CASPAR_Dactilitis','CASPAR_Distrofia_Ungueal',
                    'CASPAR_FR_Negativo','CASPAR_Formacion_Osea_Yuxtaarticular'], fila);
                initializeCASPAR();
                reponerResultados({ puntuacionCASPAR:'CASPAR_Puntuacion', resultadoCASPAR:'CASPAR_Resultado' }, fila);
            }
            campos({
                pasiValue:'PASI_Score', bsaValue:'BSA_Percentage',
                dapsaNAD68:'DAPSA_NAD68', dapsaNAT66:'DAPSA_NAT66', dapsaEvaDolorPaciente:window.R17Historia?.activa()?'EVA_Dolor':'DAPSA_EVA_Dolor_Paciente',
                dapsaEvaGlobalPaciente:window.R17Historia?.activa()?'EVA_Global':'DAPSA_EVA_Global_Paciente', dapsaPCR:'DAPSA_PCR', dapsaResult:'DAPSA_Result',
                dapsaCategoria:'DAPSA_Categoria', mdaNAT:'MDA_NAT', mdaNAD:'MDA_NAD', mdaPsoriasis:'MDA_PASI',
                mdaEvaDolor:'MDA_Dolor', mdaEvaGlobal:'MDA_Global', mdaHAQ:'MDA_HAQ', mdaLEI:'MDA_Entesitis',
                mdaCumplidos:'MDA_Criterios_Cumplidos'
            });
            const estado = String(fila.MDA_Cumple ?? '').trim().toUpperCase();
            api.poner('mdaResultadoFinal', estado === 'SI' ? 'MDA ALCANZADO' : estado === 'NO' ? 'MDA NO ALCANZADO' : 'MDA PENDIENTE');
        }
    };
})();
