// REU-09.2A · Lectura de una sola fila en los controles de la visita guardada.
// No se consulta el resto de la historia ni se ejecutan cálculos de captura.
(function () {
    'use strict';
    const porId = id => document.getElementById(id);
    const estado = valor => String(valor ?? '').trim().toUpperCase();

    function cabecera(fila, dx, { poner, marcar, dato }) {
        poner('idPaciente', fila.ID_Paciente);
        poner('nombrePaciente', fila.Nombre_Paciente);
        poner('fechaVisita', fila.Fecha_Visita);
        poner('fechaNacimiento', fila.Fecha_Nacimiento);
        poner('sexoPaciente', normalizeSexoPacienteValue(fila.Sexo));

        // El selector recibe la etiqueta de la columna 8. Un texto ajeno al
        // catálogo se conserva literalmente en el campo «Otro diagnóstico».
        const literal = dato(fila.Diagnostico_Secundario) ? String(fila.Diagnostico_Secundario) : '';
        const opcion = [...porId('diagnosticoPrimario').options].find(o => o.value && o.text === literal);
        const libre = !!literal && (!opcion || opcion.value === dx);
        poner('diagnosticoSecundario', libre ? '__otro' : opcion?.value || '');
        porId('secundarioDetalle').hidden = !libre;
        if (libre) poner('secundarioOtro', literal);
        poner('situacionDiagnostica', fila.Situacion_Diagnostica);

        // Adaptar el formulario puede proponer el código o la monográfica de
        // hoy. Prima exclusivamente el valor registrado en aquel acto.
        const cie = dato(fila.Codigo_CIE10) ? String(fila.Codigo_CIE10) : '';
        const catalogo = window.FarmaciaCodigosPatologia?.buscar(dx);
        const detalle = cie && cie === catalogo?.cie10 && catalogo.cie10Texto;
        porId('codigoCie10Diagnostico').textContent = cie
            ? 'CIE-10: ' + cie + (detalle ? ' (' + detalle + ')' : '') : '';
        const consulta = dato(fila.Codigo_Consulta);
        marcar('consultaMonografica', consulta);
        porId('consultaMonograficaCampo').hidden = !consulta;
        if (consulta) porId('consultaMonograficaTexto').textContent = 'Consulta monográfica (' + fila.Codigo_Consulta + ')';
    }

    function biomarcadores(fila, dx, { poner, chip, dato }) {
        for (const [id, columna] of Object.entries({ hlaB27: 'HLA_B27', fr: 'FR', apcc: 'APCC', ana: 'ANA' })) {
            const valor = estado(fila[columna]);
            const elegido = valor === 'ND' ? 'no-analizado' : valor.toLowerCase();
            for (const boton of porId(id + 'Container').querySelectorAll('.biomarker-badge')) {
                chip(boton, boton.dataset.value === elegido);
            }
        }
        // El detalle de 385/460 no acredita por sí solo un ANA positivo.
        HubTools.cabeceraReuma.actualizarBiomarcadores();
        const detalle = dx === 'les' ? fila.ANA_LES : dx === 'sjogren' ? fila.ANA_Sjogren : '';
        if (porId('anaDetalle').hidden || !dato(detalle)) return;
        for (const parte of String(detalle).split(' · ')) {
            const razon = /^1\/([1-9]\d{0,6})$/.exec(parte);
            if (!razon) {
                poner('anaPatron', parte);
            } else if ([...porId('anaTitulo').options].some(o => o.value === parte)) {
                poner('anaTitulo', parte);
            } else {
                poner('anaTitulo', 'otro');
                poner('anaDilucion', razon[1]);
            }
        }
        HubTools.cabeceraReuma.actualizarBiomarcadores();
    }

    // exportarBloqueChips deja vacíos los controles no ofrecidos o sin
    // contestar. «Ninguna» exige NO explícito en todo el grupo ofrecido.
    function bloque(nombre, fila, chip, columnas = HubTools.form.columnasAntecedentes[nombre]) {
        const ofrecidos = [];
        for (const [clave, columna] of Object.entries(columnas)) {
            const boton = document.querySelector('[data-nx-bloque="' + nombre + '"] .toggle-btn[data-value="' + clave + '"]');
            if (!boton || boton.style.display === 'none') continue;
            const valor = estado(fila[columna]);
            chip(boton, valor === 'SI');
            ofrecidos.push(valor);
        }
        if (ofrecidos.length && ofrecidos.every(v => v === 'NO')) window.NexusBloqueNinguna.marcar(nombre, true);
    }

    function antecedentes(fila, dx, { poner, chip, seguimiento, dato }) {
        bloque('comorbilidad', fila, chip);
        bloque('antecedentesFamiliares', fila, chip);
        if (seguimiento || dx === 'espa' || dx === 'aps') bloque('extraArticular', fila, chip);
        if (!seguimiento && dx === 'aps') bloque('afectacionPsoriasis', fila, chip, {
            'cuero-cabelludo': 'Psoriasis_Cuero_Cabelludo', ungueal: 'Psoriasis_Ungueal',
            extensora: 'Psoriasis_Extensora', pliegues: 'Psoriasis_Pliegues', palmoplantar: 'Psoriasis_Palmoplantar'
        });

        const toxicos = HubTools.form.columnasAntecedentes.toxicos;
        for (const [clave, columna] of Object.entries(toxicos)) {
            const casilla = document.querySelector('input[name="toxico"][value="' + clave + '"]');
            casilla.checked = estado(fila[columna]) === 'SI';
            const descripcion = fila[columna + '_Desc'];
            poner(clave + 'Desc', descripcion);
            if (seguimiento) porId(clave + 'Desc').hidden = !casilla.checked && !dato(descripcion);
        }
        if (Object.values(toxicos).every(columna => estado(fila[columna]) === 'NO')) window.NexusBloqueNinguna.marcar('toxicos', true);
    }

    HubTools.consultaCampos = function (fila, dx, api) {
        cabecera(fila, dx, api);
        biomarcadores(fila, dx, api);
        antecedentes(fila, dx, api);
        const campos = {
            inicioSintomas: 'Inicio_Sintomas', inicioPsoriasis: 'Inicio_Psoriasis',
            dolorAxial: 'Dolor_Axial', rigidezMatutina: 'Rigidez_Matutina', duracionRigidez: 'Duracion_Rigidez',
            irradiacionNalgas: 'Irradiacion_Nalgas', clinicaAxialPresente: 'Clinica_Axial_Presente',
            peso: 'Peso', talla: 'Talla', imc: 'IMC', ta: 'TA',
            evaGlobal: 'EVA_Global', evaDolor: 'EVA_Dolor',
            descripcionDolorPeriferico: 'Dolor_Periferico_Descripcion', schober: 'Schober',
            distanciaIntermaleolar: 'Distancia_Intermaleolar', rotacionCervical: 'Rotacion_Cervical',
            flexionCervical: 'Flexion_Cervical', distanciaOP: 'Distancia_OP', distanciaTP: 'Distancia_TP',
            expansionToracica: 'Expansion_Toracica', maniobrasSacroiliacas: 'Maniobras_Sacroiliacas',
            comentariosSacroiliacas: 'Comentarios_Sacroiliacas', hallazgosPielOjos: 'Hallazgos_Piel_Ojos',
            otrasExploraciones: 'Otras_Exploraciones', hallazgosRadiografia: 'Hallazgos_Radiografia',
            hallazgosRMN: 'Hallazgos_RMN', fechaProximaRevision: 'Fecha_Proxima_Revision',
            estadoPrebiologicoAnalitica: 'Estado_Prebiologico_Analitica',
            estadoPrebiologicoMedicinaPreventiva: 'Estado_Prebiologico_Medicina_Preventiva',
            observacionesPrebiologico: 'Observaciones_Prebiologico', comentariosAdicionales: 'Comentarios_Adicionales'
        };
        for (const [id, columna] of Object.entries(campos)) api.poner(id, fila[columna]);
        if (api.seguimiento) {
            api.poner('fechaInicioTratamiento', fila.Fecha_Inicio_Tratamiento);
            api.poner('rigidezMatutinaMin', fila.Rigidez_Matutina_Min);
            api.poner('evaFatiga', fila.EVA_Fatiga);
            api.marcar('sinCambiosManifestaciones', fila.Sin_Cambios_Manifestaciones);
            api.marcar('sinCambiosComorbilidades', fila.Sin_Cambios_Comorbilidades);
        } else {
            document.querySelector('input[name="apofisalgia"]').checked = estado(fila.Apofisalgia) === 'SI';
        }
    };
})();
