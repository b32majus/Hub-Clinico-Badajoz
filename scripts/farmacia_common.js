'use strict';

(function () {
    // Las hojas históricas del libro no habilitan un circuito asistencial.
    window.FarmaciaServicioPendiente = function (service) {
        return !!service && !['Dermatología', 'Reumatología', 'Digestivo'].includes(service);
    };
    window.FarmaciaAvisoServicio = function (control) {
        if (!control || !control.insertAdjacentElement) return false;
        var pending = window.FarmaciaServicioPendiente(control.value);
        var id = control.id + 'AvisoRegistro';
        var notice = document.getElementById(id);
        if (!notice) {
            notice = document.createElement('p');
            notice.id = id;
            notice.className = 'nx-campo__ayuda';
            notice.setAttribute('role','status');
            control.closest('.nx-campo').appendChild(notice);
        }
        notice.textContent = pending ? 'Servicio previsto. Todavía no dispone de formulario propio ni de registro en Excel.' : '';
        notice.hidden = !pending;
        return pending;
    };

    // Solo el botón registra hoy. La fecha procede del calendario local.
    function enableLocalDates() {
        ['fhManualFecha', 'fhDermaFecha', 'fhDigFecha', 'fhPvFecha', 'fhSegFecha'].forEach(function (id) {
            var input = document.getElementById(id);
            if (!input || !input.insertAdjacentElement || document.getElementById(id + 'Hoy')) return;
            var button = document.createElement('button');
            button.id = id + 'Hoy';
            button.type = 'button';
            button.className = 'nx-boton nx-boton--secundario';
            button.textContent = 'Hoy';
            button.addEventListener('click', function () {
                if (input.disabled || input.readOnly) return;
                var d = new Date();
                input.value = [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
                input.dispatchEvent(new Event('input', { bubbles: true }));
                input.dispatchEvent(new Event('change', { bubbles: true }));
            });
            input.insertAdjacentElement('afterend', button);
            function sync() { button.hidden = input.disabled || input.readOnly; }
            sync();
            new MutationObserver(sync).observe(input, {attributes:true, attributeFilter:['readonly','disabled']});
        });
    }
    if (typeof document !== 'undefined' && document.addEventListener) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enableLocalDates);
        else enableLocalDates();
    }

    /* #714 tramo 1: puntero del paciente actual de Farmacia en
       sessionStorage (como Reuma). Ninguna dirección ni enlace lleva cip,
       id, patient_id, identifier_system, generation, fh_session ni
       patologia. Solo datos sintéticos; nunca localStorage. */
    window.FarmaciaPatientPointer = Object.freeze((function () {
        var KEY = 'promueve.fh.currentPatientPointer.v1';

        function storage() {
            try {
                if (typeof sessionStorage === 'undefined' || !sessionStorage) return null;
                return sessionStorage;
            } catch (problem) {
                return null;
            }
        }

        function write(value) {
            var store = storage();
            var source = value || {};
            var cip = typeof source.cip === 'string' ? source.cip.trim() : '';
            var patologia = typeof source.patologia === 'string' ? source.patologia : '';
            if (!store || !cip) return;
            try {
                store.setItem(KEY, JSON.stringify({ cip: cip, patologia: patologia || '' }));
            } catch (problem) {
                /* sessionStorage puede fallar: sin puntero, fail closed. */
            }
        }

        function read() {
            var store = storage();
            if (!store) return null;
            try {
                var raw = store.getItem(KEY);
                if (raw === null) return null;
                var value = JSON.parse(raw);
                if (!value || typeof value !== 'object' || typeof value.cip !== 'string' || !value.cip.trim()) return null;
                return { cip: value.cip.trim(), patologia: typeof value.patologia === 'string' ? value.patologia : '' };
            } catch (problem) {
                return null;
            }
        }

        function clear() {
            var store = storage();
            if (!store) return;
            try {
                store.removeItem(KEY);
            } catch (problem) {
                /* noop */
            }
        }

        return { KEY: KEY, read: read, write: write, clear: clear };
    })());

    const qs = (selector, scope = document) => scope.querySelector(selector);
    const qsa = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

    const patients = {
        'CIP-DEMO-FH-001': {
            nombre: 'Paciente Demo FH-001', cip: 'CIP-DEMO-FH-001', edad: '48', sexo: 'Mujer', servicio: 'Dermatología', servicioSlug: 'dermatologia',
            patologia: 'Hidradenitis supurativa', farmaco: 'Secukinumab 300 mg', dosis: '300 mg', pauta: 'SC / cada 4 semanas', via: 'SC',
            estado: 'followup', estadoLabel: 'En seguimiento', fechaSolicitud: '2026-05-10', ultimaSolicitud: '2026-05-10',
            analitica: 'Analítica y vacunación completas según protocolo prebiológico demo.', scores: 'IHS4 demo: 9 → 5 (mejoría); DLQI demo: 14 → 8',
            ultimaVisita: '2026-06-01', adherencia: 'Alta (Morisky-Green: 4/4)', efectosAdversos: 'Reacción cutánea leve (2026-05-25, resuelta)', proms: 'DLQI 8; EVA picor 3/10', primeraVisita: '2026-05-12', seguimiento: 'Seguimiento abierto',
            ihs4: 9,
            hurley: 'Hurley II',
            dlqi: 14,
            localizacion: 'Axilar bilateral',
            tiempoEvolucion: '3 años',
            tratamientosPreviosHS: {
                doxiciclinaClindamicina: true,
                rifampicinaClindamicina: true,
                otrosAtb: true,
                otrosAtbTexto: 'Minociclina 6 meses'
            },
            biologicosPrevios: {
                adalimumab: true,
                adalimumabDuracion: '6 meses',
                adalimumabMotivo: 'Fallo secundario',
                otrosBiologicos: false,
                otrosBiologicosFarmaco: '',
                otrosBiologicosMotivo: ''
            },
            analiticaEstruct: {
                fecha: '2026-05-01',
                reciente: 'si',
                hemograma: true,
                bioquimica: true,
                mantoux: 'Negativo',
                serologias: 'Negativo',
                vacunacion: 'si',
                observaciones: 'Vacunas al día antes del inicio.'
            },
            comorbilidades: {
                imc: '30.2',
                tabaquismo: 'Exfumador',
                paquetesAno: '',
                diabetes: 'no',
                hba1c: '',
                sindromeMetabolico: 'si',
                otras: 'Obesidad grado I.'
            },
            motivoClinico: 'HS Hurley II refractaria a antibioterapia oral, candidata a biológico.',
            principioActivo: 'Secukinumab'
        },
        'CIP-DEMO-FH-002': {
            nombre: 'Paciente Demo FH-002', cip: 'CIP-DEMO-FH-002', edad: '35', sexo: 'Hombre', servicio: 'Dermatología', servicioSlug: 'dermatologia',
            patologia: 'Hidradenitis supurativa', farmaco: 'Adalimumab 80/40 mg', farmaco_solicitado: 'Adalimumab 80/40 mg', dosis: '80 mg inducción; 40 mg mantenimiento', pauta: 'SC / semanal según fase', via: 'SC',
            estado: 'pending', estadoLabel: 'Pendiente', fechaSolicitud: '2026-06-06', ultimaSolicitud: '2026-06-06',
            analitica: 'Analítica completa; cribado infeccioso (Mantoux, serologías) y vacunación pendientes.', scores: 'IHS4 demo: 12; DLQI demo: 16',
            ultimaVisita: '—', adherencia: 'Sin registro', efectosAdversos: 'No registrados', proms: 'Basal pendiente', primeraVisita: 'Pendiente', seguimiento: 'No iniciado',
            ihs4: 12,
            hurley: 'Hurley III',
            dlqi: 16,
            localizacion: 'Inguinal bilateral y axilar',
            tiempoEvolucion: '5 años',
            tratamientosPreviosHS: {
                doxiciclinaClindamicina: true,
                rifampicinaClindamicina: true,
                otrosAtb: false,
                otrosAtbTexto: ''
            },
            biologicosPrevios: {
                adalimumab: false,
                adalimumabDuracion: '',
                adalimumabMotivo: '',
                otrosBiologicos: false,
                otrosBiologicosFarmaco: '',
                otrosBiologicosMotivo: ''
            },
            analiticaEstruct: {
                fecha: '2026-06-01',
                reciente: 'si',
                hemograma: true,
                bioquimica: true,
                mantoux: 'Pendiente',
                serologias: 'Pendiente',
                serologiasVhb: 'Negativo',
                serologiasVhc: 'Negativo',
                serologiasVih: 'Negativo',
                vacunacion: 'pendiente',
                observaciones: ''
            },
            comorbilidades: {
                imc: '28.5',
                tabaquismo: 'Activo',
                paquetesAno: '15',
                diabetes: 'no',
                hba1c: '',
                sindromeMetabolico: 'no',
                otras: ''
            },
            motivoClinico: 'HS Hurley III refractaria a múltiples líneas de antibióticos. Candidata a adalimumab.',
            principioActivo: 'Adalimumab'
        },
        'CIP-DEMO-FH-003': {
            nombre: 'Paciente Demo FH-003', cip: 'CIP-DEMO-FH-003', edad: '52', sexo: 'Mujer', servicio: 'Reumatología', servicioSlug: 'reumatologia',
            patologia: 'Artritis Reumatoide (AR)', farmaco: 'Adalimumab 40 mg', dosis: '40 mg', pauta: 'SC / cada 2 semanas', via: 'SC',
            estado: 'validated', estadoLabel: 'Validado', fechaSolicitud: '2026-03-15', ultimaSolicitud: '2026-03-15',
            analitica: 'Prebiológico demo apto. Vacunación VHB y antineumocócica completa.', scores: 'DAS28 demo: 3.2; HAQ demo: 1.1',
            ultimaVisita: '—', adherencia: 'Sin registro (primera visita pendiente)', efectosAdversos: 'No registrados', proms: 'HAQ 1.1 (basal); EVA dolor 4/10', primeraVisita: 'Pendiente', seguimiento: 'No iniciado'
        },
        'CIP-DEMO-FH-004': {
            nombre: 'Paciente Demo FH-004', cip: 'CIP-DEMO-FH-004', edad: '44', sexo: 'Mujer', servicio: 'Reumatología', servicioSlug: 'reumatologia',
            patologia: 'LES / Síndrome de Sjögren', farmaco: 'Belimumab + Rituximab (demo multibiológico)', dosis: 'Belimumab 200 mg SC semanal + Rituximab 1 g IV semestral', pauta: 'L2 semanal + L3 semestral', via: 'SC / IV',
            estado: 'followup', estadoLabel: 'En seguimiento', fechaSolicitud: '2026-02-14', ultimaSolicitud: '2026-05-28',
            analitica: 'Seguimiento analítico activo. Caso sintético multibiológico para validación exploratoria.', scores: 'SLEDAI demo: 12 → 6; EVA dolor 6 → 3',
            ultimaVisita: '2026-06-09', adherencia: 'Alta (Morisky-Green: 4/4)', efectosAdversos: 'Infección respiratoria leve-moderada en evaluación causal', proms: 'HAQ 0.9; EVA dolor 3/10', primeraVisita: '2026-02-20', seguimiento: 'Seguimiento multibiológico abierto',
            principioActivo: 'Belimumab + Rituximab',
            biologicos: [
                {
                    linea_id: 'BIO-FH-004-L1',
                    orden: 1,
                    nombre_linea: 'Abatacept',
                    nombre_comercial: 'Orencia',
                    principio_activo: 'Abatacept',
                    dosis: '125 mg',
                    via: 'SC',
                    pauta: 'Semanal',
                    fecha_inicio: '2025-09-01',
                    fecha_fin: '2026-02-10',
                    estado_linea: 'historico',
                    tipo_relacion: 'cambio_terapeutico',
                    es_principal: false,
                    tratamiento_id_principal: 'TRAT-FH-004-A'
                },
                {
                    linea_id: 'BIO-FH-004-L2',
                    orden: 2,
                    nombre_linea: 'Belimumab',
                    nombre_comercial: 'Benlysta',
                    principio_activo: 'Belimumab',
                    dosis: '200 mg',
                    via: 'SC',
                    pauta: 'Semanal',
                    fecha_inicio: '2026-02-20',
                    fecha_fin: '',
                    estado_linea: 'activo',
                    tipo_relacion: 'base',
                    es_principal: true,
                    tratamiento_id_principal: 'TRAT-FH-004-B'
                },
                {
                    linea_id: 'BIO-FH-004-L3',
                    orden: 3,
                    nombre_linea: 'Rituximab',
                    nombre_comercial: 'Rixathon',
                    principio_activo: 'Rituximab',
                    dosis: '1 g',
                    via: 'IV',
                    pauta: 'Dias 1 y 15 cada 6 meses',
                    fecha_inicio: '2026-05-28',
                    fecha_fin: '',
                    estado_linea: 'añadido',
                    tipo_relacion: 'tratamiento_añadido',
                    es_principal: false,
                    tratamiento_id_principal: 'TRAT-FH-004-C'
                }
            ]
        }
    };

    /* #1032: en la publicación del piloto no se cargan pacientes de ejemplo. */
    if (window.FARMACIA_MODO && window.FARMACIA_MODO.pacientesDemo === false) {
        Object.keys(patients).forEach(function (key) { delete patients[key]; });
    }

    /* #1054/#1063: una entrada por nombre de la lista central de profesionales
       de prueba; sin la lista, el array queda vacío. */
    const nombresProfesionalesPrueba = typeof window !== 'undefined' && Array.isArray(window.NexusProfesionales)
        ? window.NexusProfesionales
        : [];
    const profesionales = nombresProfesionalesPrueba.map(function (nombre, indice) {
        const numero = indice + 1;
        return {
            id: 'PRO-' + (numero < 10 ? '0' : '') + numero,
            nombre: nombre,
            rol: 'Profesional de prueba',
            especialidad: '',
            estado: 'Activo'
        };
    });

    const patologiaPorServicio = {
        dermatologia: ['Hidradenitis supurativa', 'Psoriasis', 'Dermatitis atópica', 'Vitíligo', 'Alopecia areata', 'Eczema crónico de manos'],
        reumatologia: ['Artritis Reumatoide (AR)', 'EspA radiográfica', 'EspA no radiográfica', 'Artritis Psoriásica (APs)', 'LES', 'Síndrome de Sjögren', 'Osteoporosis'],
        digestivo: ['Enfermedad de Crohn', 'Colitis ulcerosa', 'Otro'],
        oncologia: ['Indicación oncológica demo', 'Otro'],
        otro: ['Especificar en observaciones']
    };


    // Inicio conserva sus claves históricas. Las consultas comparten opciones y texto libre.
    const indicacionesVisita = {
        'Dermatología': [...patologiaPorServicio.dermatologia, 'Otra'],
        'Reumatología': [...patologiaPorServicio.reumatologia, 'Otra'],
        'Digestivo': [...patologiaPorServicio.digestivo.filter(p => p !== 'Otro'), 'Otra'],
        'Alergología': ['Urticaria crónica espontánea', 'Otra'],
        'Oncología': ['Indicación oncológica', 'Otra'],
        'Medicina Interna': ['Otra'],
        'Otro': ['Otra']
    };

    function restoreVisitChoice(id, value, other, codeOnly) {
        const select = document.getElementById(id);
        const detail = document.getElementById(id + 'Otro');
        if (!select) return '';
        const text = String(value || '').trim();
        const placeholder = ['Otro', 'Otra', 'Especificar en observaciones'].includes(text);
        select.value = placeholder ? other : text;
        if (text && !select.value && other === 'Otra') {
            const codes = window.FarmaciaCodigosPatologia;
            const ses = codes?.buscar(text)?.ses;
            const matches = Array.from(select.options).filter(o => ses && !o.disabled && codes.buscar(o.value)?.ses === ses);
            if (matches.length === 1) select.value = matches[0].value;
        }
        // Un código sin etiqueta no es una declaración de «Otro». Conservar
        // el contexto original del libro sin atribuir otro destino al acto.
        if (text && !select.value && text !== codeOnly) select.value = other;
        if (detail) {
            detail.classList.toggle('hidden', select.value !== other);
            detail.value = select.value === other && !placeholder ? text : '';
        }
        return select.value;
    }

    function visibleVisitChoice(id, other) {
        const selected = document.getElementById(id)?.value || '';
        return selected === other ? (document.getElementById(id + 'Otro')?.value || '').trim() : selected;
    }

    const IMPORT_STORAGE_KEYS = {
        enfermeria: 'farmaciaDemo.enfermeriaImport',
        farmacia: 'farmaciaDemo.farmaciaImport'
    };

    const IMPORT_FIELD_ALIASES = {
        cip: ['cip', 'codigo paciente', 'codigo_paciente', 'id paciente', 'id_paciente', 'paciente id', 'patient id', 'patient_id'],
        nombre: ['nombre', 'nombre paciente', 'paciente', 'patient', 'apellidos y nombre'],
        servicio: ['servicio', 'unidad', 'especialidad', 'servicio origen', 'origen'],
        patologia: ['patologia', 'patología', 'diagnostico', 'diagnóstico', 'indicacion', 'indicación', 'proceso'],
        farmaco: ['farmaco', 'fármaco', 'medicamento', 'tratamiento', 'biologico', 'biológico', 'nombre comercial'],
        principioActivo: ['principio activo', 'principio_activo', 'molecula', 'molécula', 'pa'],
        dosis: ['dosis', 'dose'],
        via: ['via', 'vía', 'route'],
        pauta: ['pauta', 'intervalo', 'frecuencia', 'posologia', 'posología'],
        fecha: ['fecha', 'fecha visita', 'fecha_visita', 'fecha solicitud', 'fecha_solicitud', 'fecha seguimiento', 'fecha_seguimiento'],
        analiticaTexto: ['analitica', 'analítica', 'analiticaGlobal', 'analitica_global'],
        analiticaReciente: ['analiticaReciente', 'analitica_reciente', 'analítica reciente', 'analitica reciente'],
        fechaAnalitica: ['fechaAnalitica', 'fecha_analitica', 'analiticaFecha', 'analitica_fecha'],
        observacionesAnalitica: ['observacionesAnalitica', 'observaciones_analitica', 'observaciones analitica', 'observaciones analítica'],
        hemograma: ['hemograma', 'hemogramaSolicitado', 'hemograma_solicitado', 'hemogramaRecibido', 'hemograma_recibido', 'hemogramaCorrecto', 'hemograma_correcto', 'hemogramaOK', 'hemograma_ok', 'hemogramaFechaSolicitud', 'hemograma_fecha_solicitud', 'hemogramaFechaRecepcion', 'hemograma_fecha_recepcion', 'hemogramaObservaciones', 'hemograma_observaciones'],
        bioquimica: ['bioquimica', 'bioquímica', 'bioquimicaSolicitada', 'bioquimica_solicitada', 'bioquimicaRecibida', 'bioquimica_recibida', 'bioquimicaCorrecta', 'bioquimica_correcta', 'bioquimicaOK', 'bioquimica_ok', 'bioquimicaFechaSolicitud', 'bioquimica_fecha_solicitud', 'bioquimicaFechaRecepcion', 'bioquimica_fecha_recepcion', 'bioquimicaObservaciones', 'bioquimica_observaciones'],
        serologias: ['serologias', 'serologías', 'serologiasSolicitadas', 'serologias_solicitadas', 'serologiasRecibidas', 'serologias_recibidas', 'serologiasCorrectas', 'serologias_correctas', 'serologiasOK', 'serologias_ok', 'serologiasFechaSolicitud', 'serologias_fecha_solicitud', 'serologiasFechaRecepcion', 'serologias_fecha_recepcion', 'serologiasObservaciones', 'serologias_observaciones'],
        serologiaVhb: ['serologiaVHB', 'serologia_vhb', 'serologiasVhb', 'vhb', 'hepatitisB', 'hepatitis_b'],
        serologiaVhc: ['serologiaVHC', 'serologia_vhc', 'serologiasVhc', 'vhc', 'hepatitisC', 'hepatitis_c'],
        serologiaVih: ['serologiaVIH', 'serologia_vih', 'serologiasVih', 'vih', 'hiv'],
        mantoux: ['mantoux', 'mantouxSolicitado', 'mantoux_solicitado', 'mantouxRecibido', 'mantoux_recibido', 'mantouxResultado', 'mantoux_resultado', 'igra', 'IGRA', 'quantiferon', 'quantiFERON', 'quantiferonResultado', 'quantiferon_resultado', 'tuberculosis', 'cribadoTuberculosis', 'cribado_tuberculosis'],
        vacunacion: ['vacunacion', 'vacunación', 'vacunacionRevisada', 'vacunacion_revisada', 'vacunacionOK', 'vacunacion_ok', 'vacunasPendientes', 'vacunas_pendientes', 'vacunacionObservaciones', 'vacunacion_observaciones', 'cartillaVacunal', 'cartilla_vacunal', 'estadoVacunal', 'estado_vacunal'],
        medicinaPreventiva: ['medicinaPreventiva', 'medicina_preventiva', 'preventiva', 'medicinaPreventivaEstado', 'medicina_preventiva_estado', 'preventivaEstado', 'preventiva_estado', 'derivadoPreventiva', 'derivado_preventiva', 'interconsultaPreventiva', 'interconsulta_preventiva'],
        // FH Excel operativo (WO8) — columnas de acto farmacéutico
        tipoActoFH: ['tipo_acto_fh', 'tipo acto fh', 'tipoActoFh', 'tipo acto'],
        resultadoValidacion: ['resultado_validacion', 'resultado validacion', 'resultadoValidacion'],
        estadoRegistro: ['estado_registro', 'estado registro', 'estadoRegistro'],
        estadoLinea: ['estado_linea', 'estado linea', 'estadoLinea'],
        tipoRelacion: ['tipo_relacion', 'tipo relacion', 'tipoRelacion'],
        marcaComercial: ['marca_comercial', 'marca comercial', 'marcaComercial', 'nombre comercial', 'nombre_comercial'],
        /* Issue #366: external legacy identity name. Mapping only;
           never a new v2 semantic concept. */
        solicitudId: ['solicitud_id', 'solicitud id', 'solicitudId'],
    };

    function safeGetLocalStorage(key) {
        try { return window.localStorage.getItem(key); } catch (err) { return null; }
    }

    function safeSetLocalStorage(key, value) {
        try { window.localStorage.setItem(key, value); return true; } catch (err) { return false; }
    }

    function safeGetSessionStorage(key) {
        try { return window.sessionStorage.getItem(key); } catch (err) { return null; }
    }

    function safeSetSessionStorage(key, value) {
        try { window.sessionStorage.setItem(key, value); return true; } catch (err) { return false; }
    }

    function safeRemoveSessionStorage(key) {
        try { window.sessionStorage.removeItem(key); return true; } catch (err) { return false; }
    }

    var SESSION_STORAGE_FALLBACK = {};

    function safeParseJson(raw) {
        if (!raw) return null;
        try { return JSON.parse(raw); } catch (err) { return null; }
    }

    function normalizeHeaderToken(value) {
        return String(value || '')
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, ' ')
            .trim();
    }

    function slugifyService(value) {
        var token = normalizeHeaderToken(value);
        if (!token) return '';
        if (token.indexOf('dermat') !== -1) return 'dermatologia';
        if (token.indexOf('reumat') !== -1) return 'reumatologia';
        if (token.indexOf('digest') !== -1) return 'digestivo';
        if (token.indexOf('onco') !== -1 || token.indexOf('hemato') !== -1) return 'oncologia';
        return token.replace(/\s+/g, '_');
    }

    function inferFieldMapping(headers) {
        var mapping = {};
        var matchedHeaders = {};
        var headerList = Array.isArray(headers) ? headers.slice() : [];

        Object.keys(IMPORT_FIELD_ALIASES).forEach(function (field) {
            var aliases = IMPORT_FIELD_ALIASES[field];
            var matchedHeader = '';
            for (var i = 0; i < headerList.length; i++) {
                var header = headerList[i];
                var normalized = normalizeHeaderToken(header);
                for (var j = 0; j < aliases.length; j++) {
                    var alias = normalizeHeaderToken(aliases[j]);
                    if (normalized === alias || normalized.indexOf(alias) !== -1 || alias.indexOf(normalized) !== -1) {
                        matchedHeader = header;
                        break;
                    }
                }
                if (matchedHeader) break;
            }
            mapping[field] = matchedHeader;
            if (matchedHeader) matchedHeaders[matchedHeader] = true;
        });

        return {
            mapping: mapping,
            unrecognizedHeaders: headerList.filter(function (header) { return !matchedHeaders[header]; })
        };
    }

    function getFirstValue(row, aliases) {
        if (!row || !Array.isArray(aliases)) return undefined;
        for (var i = 0; i < aliases.length; i++) {
            var alias = aliases[i];
            // Try exact key match first
            if (row.hasOwnProperty(alias) && row[alias] !== undefined && row[alias] !== null && String(row[alias]).trim() !== "") {
                return row[alias];
            }
        }
        // Fallback: normalized match
        var normalizedRow = {};
        Object.keys(row).forEach(function(key) {
            normalizedRow[normalizeHeaderToken(key)] = row[key];
        });
        for (var j = 0; j < aliases.length; j++) {
            var normAlias = normalizeHeaderToken(aliases[j]);
            if (normalizedRow.hasOwnProperty(normAlias) && normalizedRow[normAlias] !== undefined && normalizedRow[normAlias] !== null && String(normalizedRow[normAlias]).trim() !== "") {
                return normalizedRow[normAlias];
            }
        }
        return undefined;
    }

    function normalizeBooleanLike(value) {
        if (value === true) return "ok";
        if (value === false) return "pendiente";
        if (value === undefined || value === null) return "no_informado";
        var s = String(value).trim();
        if (s === "" || s === "—") return "no_informado";
        var n = s.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
        if (/^(si|sí|ok|correcto|correcta|completo|completa|completado|completada|revisado|revisada|negativo|negativa|negativos|negativas)$/.test(n)) return "ok";
        if (/^(pendiente|solicitado|solicitada|en curso|por revisar|falta)$/.test(n)) return "pendiente";
        if (/^(positivo|positiva|alterado|alterada|reactivo|reactiva|contraindicado|contraindicada|alerta)$/.test(n)) return "alerta";
        if (/^(no aplica|n\/a|na|no procede|no aplicable)$/.test(n)) return "no_aplica";
        // Texto libre no claro: conservar como texto
        return s;
    }

    function normalizePautaString(pautaString) {
        var catalog = (typeof window !== 'undefined' && window.FarmaciaPautasCatalog) ? window.FarmaciaPautasCatalog : null;
        if (catalog && typeof catalog.normalizePautaLabel === 'function') {
            return catalog.normalizePautaLabel(String(pautaString || ''));
        }
        return null;
    }

    function buildAnaliticaEstructFromImport(row, mapping) {
        if (!row || !mapping) return null;
        var hasAny = false;
        var result = {};

        // Fecha analítica — solo de grupo fechaAnalitica
        var fechaVal = getFirstValue(row, mapping.fechaAnalitica ? IMPORT_FIELD_ALIASES.fechaAnalitica : []);
        if (fechaVal !== undefined) { result.fecha = String(fechaVal).trim(); hasAny = true; }

        // Reciente — solo de grupo analiticaReciente
        var recienteVal = getFirstValue(row, mapping.analiticaReciente ? IMPORT_FIELD_ALIASES.analiticaReciente : []);
        if (recienteVal !== undefined) { result.reciente = normalizeBooleanLike(recienteVal); hasAny = true; }

        // Observaciones — solo de grupo observacionesAnalitica
        var obsVal = getFirstValue(row, mapping.observacionesAnalitica ? IMPORT_FIELD_ALIASES.observacionesAnalitica : []);
        if (obsVal !== undefined && typeof obsVal === "string" && obsVal.trim().length > 0) {
            var trimmed = obsVal.trim();
            if (trimmed.length > 5) {
                result.observaciones = trimmed;
                hasAny = true;
            }
        }

        // Hemograma
        var hemogramaVal = getFirstValue(row, mapping.hemograma ? IMPORT_FIELD_ALIASES.hemograma : []);
        if (hemogramaVal !== undefined) { result.hemograma = normalizeBooleanLike(hemogramaVal); hasAny = true; }

        // Bioquímica
        var bioquimicaVal = getFirstValue(row, mapping.bioquimica ? IMPORT_FIELD_ALIASES.bioquimica : []);
        if (bioquimicaVal !== undefined) { result.bioquimica = normalizeBooleanLike(bioquimicaVal); hasAny = true; }

        // Serologías individuales
        var vhbVal = getFirstValue(row, mapping.serologiaVhb ? IMPORT_FIELD_ALIASES.serologiaVhb : []);
        if (vhbVal !== undefined) { result.serologiasVhb = normalizeBooleanLike(vhbVal); hasAny = true; }

        var vhcVal = getFirstValue(row, mapping.serologiaVhc ? IMPORT_FIELD_ALIASES.serologiaVhc : []);
        if (vhcVal !== undefined) { result.serologiasVhc = normalizeBooleanLike(vhcVal); hasAny = true; }

        var vihVal = getFirstValue(row, mapping.serologiaVih ? IMPORT_FIELD_ALIASES.serologiaVih : []);
        if (vihVal !== undefined) { result.serologiasVih = normalizeBooleanLike(vihVal); hasAny = true; }

        // Serologías global (solo si no hay individuales)
        if (vhbVal === undefined && vhcVal === undefined && vihVal === undefined) {
            var seroGlobal = getFirstValue(row, mapping.serologias ? IMPORT_FIELD_ALIASES.serologias : []);
            if (seroGlobal !== undefined) { result.serologias = normalizeBooleanLike(seroGlobal); hasAny = true; }
        }

        // Mantoux / IGRA
        var mantouxVal = getFirstValue(row, mapping.mantoux ? IMPORT_FIELD_ALIASES.mantoux : []);
        if (mantouxVal !== undefined) { result.mantoux = normalizeBooleanLike(mantouxVal); hasAny = true; }

        // Vacunación
        var vacunacionVal = getFirstValue(row, mapping.vacunacion ? IMPORT_FIELD_ALIASES.vacunacion : []);
        if (vacunacionVal !== undefined) { result.vacunacion = normalizeBooleanLike(vacunacionVal); hasAny = true; }

        if (!hasAny) return null;

        // reciente: solo si hay columna explícita (analiticaReciente, analitica_reciente, etc.)
        // No inferir desde hemograma+bioquimica — recencia requiere fecha o campo explícito.

        return result;
    }

    /* ── Helpers de clasificación de importación WO8.1c.2 ─────────────────── */

    /**
     * Determina si un paciente/registro importado representa un acto farmacéutico
     * ya registrado/completado por Farmacia (no una solicitud pendiente).
     */
    function isPharmacyAct(patient) {
        if (!patient) return false;
        var source = String(patient.importSource || '').toLowerCase();
        return source.indexOf('farmacia') !== -1;
    }

    /**
     * Determina si un registro importado es una solicitud de validación genuina
     * (Enfermería / solicitud clínica explícita).
     */
    function isValidationRequest(patient) {
        if (!patient) return false;
        var source = String(patient.importSource || '').toLowerCase();
        if (source.indexOf('enfermer') !== -1) return true;
        // Explícitamente marcado como solicitud
        if (patient.estado_solicitud_validacion === 'pendiente') return true;
        if (patient.origen_solicitud === 'enfermeria') return true;
        return false;
    }

    /**
     * Decide si un registro debe aparecer en la bandeja de pendientes de validación.
     * - Actos farmacéuticos de Farmacia NO aparecen por defecto.
     * - Solicitudes de Enfermería SÍ aparecen.
     * - Excepción: fila de Farmacia marcada explícitamente como pendiente.
     */
    function shouldAppearInValidationInbox(patient) {
        if (!patient) return false;

        // Si es solicitud de Enfermería → evaluar por estado prebiológico
        if (isValidationRequest(patient)) {
            // Solo aplicar filtro de estado si es específicamente de Enfermería
            var source = String(patient.importSource || '').toLowerCase();
            if (source.indexOf('enfermer') !== -1) {
                return shouldEnfermeriaRowAppearInValidationInbox(patient);
            }
            // Solicitud clínica explícita (no de Enfermería) → sí aparece
            if (patient.estado_solicitud_validacion === 'pendiente') return true;
            if (patient.origen_solicitud === 'enfermeria') return shouldEnfermeriaRowAppearInValidationInbox(patient);
            if (patient.tipo_origen === 'enfermeria_inicio_biologico') return shouldEnfermeriaRowAppearInValidationInbox(patient);
            return true; // legacy: otras solicitudes aparecen como pendientes
        }

        // Si es acto de Farmacia → solo si está explícitamente pendiente
        if (isPharmacyAct(patient)) {
            var valResult = String(patient.resultado_validacion || '').trim().toLowerCase();
            var estReg = String(patient.estado_registro || '').trim().toLowerCase();
            if (valResult === 'pendiente' && estReg === 'pendiente_revision') return true;
            return false;
        }

        // Fallback: comportamiento legacy para otros orígenes
        if (patient.estado === 'pending') return true;
        return false;
    }

    /* ── Helpers Enfermería / Inicio Biológico WO8.1c.3 ─────────────── */

    /**
     * Determina si un registro de Enfermería debe aparecer en la bandeja
     * de validación farmacoterapéutica según su estado prebiológico.
     * Solo Estado = OK FARMACIA genera pendiente de validación.
     */
    function shouldEnfermeriaRowAppearInValidationInbox(row) {
        if (!row) return false;
        var estado = String(row.estado_prebiologico_enfermeria || row.estado || '').trim().toUpperCase();
        var esOkFarmacia = estado === 'OK FARMACIA' || estado === 'OK_FARMACIA';
        if (!esOkFarmacia) return false;
        /* Issue #367 (N3): si la fila v6 ya fue reconciliada por
           solicitud_id exacto, la bandeja la representa por su resolución,
           no por el estado Enfermería crudo. READY_TO_CITE /
           DENIED_DO_NOT_CITE / RECONCILIATION_CONFLICT dejan de estar
           "pendientes de validar"; PENDING_FH sigue. Sin reconciliación
           aplicable (legacy sin ID, demo) el comportamiento existente se
           conserva intacto. */
        var rec = row.reconciliacion_fh;
        if (rec && rec.reconciliable) {
            return rec.estado === 'PENDING_FH';
        }
        // Solo OK FARMACIA → pendiente de validación farmacoterapéutica
        return true;
    }

    /* ── Reconciliación por solicitud_id (WO-FH-ENFERMERIA-V6-N3, issue #367) ── */

    /**
     * Normaliza un tipo de acto FH quitando acentos, para reconocer
     * validacion_inicial / nueva_validacion_* de forma estable.
     */
    function fhActoToken(value) {
        return String(value || '')
            .trim()
            .toLowerCase()
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '');
    }

    /* N4: allowlist EXACTA de tipo_acto_fh que declara un acto de
       Validación FH. Derivada del contrato FH autoritativo, lista
       controlada §6.1 de tipo_acto_fh
       (docs/farmacia_export_longitudinal_contract_WO8.md):
       validacion_inicial | primera_visita | seguimiento |
       nueva_validacion_cambio | nueva_validacion_adicion | suspension |
       cambio_pauta | efecto_adverso | renovacion_continuidad | otro.
       De esa lista, solo los tres valores abajo son actos de validación;
       el resto, cualquier valor desconocido y el valor vacío NUNCA son un
       acto de validación. Coincidencia por igualdad EXACTA del token
       normalizado, nunca por subcadena ("*validacion*" ya no basta). */
    var FH_VALIDATION_ACT_TYPES = [
        'validacion_inicial',
        'nueva_validacion_cambio',
        'nueva_validacion_adicion'
    ];

    /**
     * Un acto de Farmacia es un "acto de Validación FH" SOLO si
     * tipo_acto_fh está en la allowlist EXACTA (validacion_inicial,
     * nueva_validacion_cambio, nueva_validacion_adicion). Los actos no
     * validación (primera_visita, seguimiento, suspension, cambio_pauta,
     * efecto_adverso, renovacion_continuidad, otro), los valores
     * desconocidos y el valor vacío nunca resuelven una solicitud, tengan
     * o no resultado_validacion.
     */
    function isFHValidationActCandidate(candidate) {
        if (!candidate || !isPharmacyAct(candidate)) return false;
        var tipo = fhActoToken(candidate.tipo_acto_fh);
        return FH_VALIDATION_ACT_TYPES.indexOf(tipo) !== -1;
    }

    function fhValidationActTypes() {
        return FH_VALIDATION_ACT_TYPES.slice();
    }

    /* Resultados terminales explícitos del acto de Validación FH.
       'rechazado' llega ya normalizado a 'denegado' por el adaptador
       (#366); aquí solo se aceptan valores canónicos explícitos. */
    var FH_TERMINAL_RESULTS = ['validado', 'denegado'];

    // La identidad es el ID de solicitud. El resto de datos solo permite vetar una coincidencia.
    function coincideSolicitudFH(p, row) {
        function igual(a, b) {
            function clave(x) { return String(x || '').trim().normalize('NFC').replace(/\s+/g,' ').toUpperCase(); }
            return !!clave(a) && clave(a) === clave(b);
        }
        if (row.clinical_observations_json != null && !Array.isArray(row.clinical_observations_json)) return false;
        var original = (row.clinical_observations_json || []).filter(function (o) {
            return o && o.code === 'solicitud_original_enfermeria';
        });
        if (original.length > 1 || !igual(p.cip || p.cip_demo_o_hash, row.identifier_value)) return false;
        var servicio = row.service_label, patologia = row.pathology_label, farmaco = row.requested_drug_name;
        if (original.length) {
            var origen;
            try { origen = JSON.parse(original[0].value); } catch (_) { return false; }
            if (!origen || !igual(origen.id, row.request_id) || !igual(origen.cip, row.identifier_value)) return false;
            servicio = origen.servicio;
            patologia = origen.patologia;
            farmaco = origen.farmaco;
        }
        return igual(p.servicio_origen || p.servicio, servicio) &&
            igual(p.patologia_indicacion || p.patologia, patologia) &&
            igual(p.farmaco_solicitado || (p.rawImport && p.rawImport.farmaco_solicitado) || p.farmaco, farmaco);
    }

    /**
     * Agrupa actos de Validación FH por solicitud_id EXACTO (mayúsculas).
     * - Un acto FH sin solicitud_id NO participa en la reconciliación por
     *   identidad: nunca se empareja por CIP, fármaco, fecha o servicio.
     * - resultado 'pendiente' se cuenta; valores no canónicos se ignoran
     *   (no se infiere resolución).
     */
    function collectFHValidationActsBySolicitudId(pharmacyRows) {
        var byId = {};
        (Array.isArray(pharmacyRows) ? pharmacyRows : []).forEach(function (row) {
            if (!row) return;
            var sid = String(row.solicitud_id || '').trim();
            if (!sid) return;
            var key = sid.toUpperCase();
            if (!byId[key]) {
                byId[key] = { solicitud_id: sid, terminales: [], pendientes: 0, actos_validacion: 0, actos_no_validacion: 0 };
            }
            if (isFHValidationActCandidate(row)) {
                byId[key].actos_validacion += 1;
                if (row.filaContinuidad) {
                    if (!byId[key].filas) byId[key].filas = [];
                    byId[key].filas.push(row.filaContinuidad);
                }
                var resultado = String(row.resultado_validacion || '').trim().toLowerCase();
                if (resultado === 'pendiente') {
                    byId[key].pendientes += 1;
                } else if (FH_TERMINAL_RESULTS.indexOf(resultado) !== -1 && byId[key].terminales.indexOf(resultado) === -1) {
                    byId[key].terminales.push(resultado);
                }
            } else {
                byId[key].actos_no_validacion += 1;
            }
        });
        return byId;
    }

    // Solo se llama tras comprobar SID, correspondencia y ausencia de terminales.
    function ultimoPendienteFH(filas) {
        var pendientes = (filas || []).filter(function (row) {
            return row.validation_result === 'pending';
        });
        if (!pendientes.length) return null;
        function fecha(row) {
            return Date.parse(row.occurred_at || row.recorded_at || '');
        }
        function masRecientes(rows, timestamp) {
            if (rows.length === 1) return rows;
            var latest = rows.reduce(function (max, r) { return Math.max(max, timestamp(r)); }, -Infinity);
            if (!Number.isFinite(latest)) return [];
            return rows.filter(function (r) { return timestamp(r) === latest; });
        }
        var candidatos = masRecientes(masRecientes(pendientes, fecha), function (row) {
            return Date.parse(row.recorded_at || '');
        });
        var ultimo = candidatos[0];
        if (candidatos.length !== 1) {
            return { resumen: 'Pendiente FH · Revisar el historial. No se puede determinar el último acto por fecha.' };
        }
        var solicitud = String(ultimo.request_date || '').trim();
        var dia = String(ultimo.occurred_at || '').slice(0, 10);
        return {
            acto: ultimo.source_event_id || '',
            fechaMedica: /^\d{4}-\d{2}-\d{2}$/.test(solicitud) ? solicitud : '',
            resumen: ['Pendiente FH', 'Fecha del acto: ' + (dia || 'no consta'),
                'Responsable: ' + (ultimo.professional_display || 'no consta'),
                'Motivo: ' + (ultimo.validation_pending_reason || 'no consta')].join(' · ')
        };
    }

    /**
     * Resuelve el estado de reconciliación de UNA solicitud Enfermería.
     * Matching EXCLUSIVO por solicitud_id exacto. PROHIBIDO cualquier
     * fallback por CIP, fármaco, principio activo, servicio, fecha,
     * tratamiento previo, catálogo/CIMA o heurística combinada.
     *
     * Estados de salida (issue #367):
     * - OK FARMACIA + sin actos de Validación FH con el ID → PENDING_FH
     * - OK FARMACIA + validación explícita pendiente           → PENDING_FH
     * - OK FARMACIA + validación explícita validado             → READY_TO_CITE
     * - OK FARMACIA + validación explícita denegado             → DENIED_DO_NOT_CITE
     * - OK FARMACIA + terminales incompatibles                  → RECONCILIATION_CONFLICT (fail closed)
     * - EN VIGILANCIA → NURSING_SURVEILLANCE (solo lectura, nunca recalculado)
     * - BLOQUEADO     → NURSING_BLOCKED (solo lectura, nunca recalculado)
     * - otros estados → NURSING_UNCLASSIFIED
     * - sin solicitud_id → LEGACY_NO_ID (comportamiento legacy intacto,
     *   distinguible como no reconciliable por identidad)
     *
     * Decisión documentada (#367): terminales duplicados con el MISMO valor
     * (p. ej. validado + validado) son semánticamente UNA resolución
     * explícita y no producen falso conflicto; 'pendiente' no es terminal y no
     * compite con el terminal existente. Solo la coexistencia de terminales
     * INCOMPATIBLES (validado + denegado) es conflicto, independientemente
     * del orden de filas.
     *
     * Si existe validación FH terminal para un ID cuyo registro Enfermería
     * ya no está OK FARMACIA, NO se convierte en listo para citar: se marca
     * inconsistencia de reconciliación (fail closed, no accionable).
     */
    function reconcileEnfermeriaSolicitud(nursingRow, actsById) {
        if (!nursingRow) return null;
        var estadoEnf = String(nursingRow.estado_prebiologico_enfermeria || nursingRow.estado || '')
            .trim().toUpperCase().replace(/\s+/g, '_');
        var sid = String(nursingRow.solicitud_id || '').trim();
        var acts = sid && actsById ? (actsById[sid.toUpperCase()] || null) : null;

        var result = {
            solicitud_id: sid,
            reconciliable: !!sid,
            estado_nursing: estadoEnf,
            estado: '',
            terminales: acts ? acts.terminales.slice() : [],
            actos_validacion: acts ? acts.actos_validacion : 0,
            actos_no_validacion: acts ? acts.actos_no_validacion : 0,
            inconsistencia: false,
            motivo: ''
        };

        if (!sid) {
            result.estado = 'LEGACY_NO_ID';
            result.motivo = 'Sin solicitud_id: no reconciliable por identidad (comportamiento legacy).';
            return result;
        }

        if (estadoEnf === 'OK_FARMACIA') {
            if (!acts || acts.actos_validacion === 0) {
                result.estado = 'PENDING_FH';
                result.motivo = 'OK FARMACIA sin actos de Validación FH con este solicitud_id.';
                return result;
            }
            if (acts.filas && acts.filas.some(function (fila) { return !coincideSolicitudFH(nursingRow, fila); })) {
                result.estado = 'RECONCILIATION_CONFLICT';
                result.terminales = [];
                result.motivo = 'Revisar correspondencia de paciente, servicio, indicación y fármaco solicitado.';
                return result;
            }
            if (acts.terminales.length > 1) {
                result.estado = 'RECONCILIATION_CONFLICT';
                result.motivo = 'Terminales incompatibles (' + acts.terminales.join(' + ') + ') con el mismo solicitud_id: no accionable, no se resuelve por orden de filas.';
                return result;
            }
            if (acts.terminales.length === 1) {
                result.estado = acts.terminales[0] === 'validado' ? 'READY_TO_CITE' : 'DENIED_DO_NOT_CITE';
                result.motivo = 'Validación FH explícita "' + acts.terminales[0] + '" con el mismo solicitud_id.';
                return result;
            }
            result.estado = 'PENDING_FH';
            var pendiente = ultimoPendienteFH(acts.filas);
            if (pendiente) result.pendienteFH = pendiente;
            result.motivo = 'Solo actos de validación pendientes o no terminales con este solicitud_id.';
            return result;
        }

        if (estadoEnf === 'EN_VIGILANCIA' || estadoEnf === 'BLOQUEADO') {
            result.estado = estadoEnf === 'EN_VIGILANCIA' ? 'NURSING_SURVEILLANCE' : 'NURSING_BLOCKED';
            if (acts && acts.terminales.length > 0) {
                result.inconsistencia = true;
                result.motivo = 'Incidencia de reconciliación: validación FH terminal (' + acts.terminales.join(' + ') + ') con Enfermería ' + estadoEnf + '. No accionable, no se marca lista para citar.';
            } else {
                result.motivo = 'Estado Enfermería ' + estadoEnf + ' (solo lectura, no recalculado).';
            }
            return result;
        }

        result.estado = 'NURSING_UNCLASSIFIED';
        result.motivo = 'Estado Enfermería sin clasificación.';
        return result;
    }

    /**
     * Reconcilia un conjunto de solicitudes Enfermería contra los actos FH de
     * Farmacia. Función PURA y determinista: el resultado depende solo de los
     * contenidos de las dos fuentes activas, nunca del orden de carga, del
     * orden de filas ni de estado visual previo.
     */
    function reconcileEnfermeriaSolicitudes(nursingRows, pharmacyRows) {
        var actsById = collectFHValidationActsBySolicitudId(pharmacyRows);
        return (Array.isArray(nursingRows) ? nursingRows : [])
            .map(function (row) {
                return reconcileEnfermeriaSolicitud(row, actsById);
            })
            .filter(Boolean);
    }

    /**
     * Indica si un candidato importado es una solicitud Enfermería
     * (cualquier formato, incluido legacy) para el conjunto de entrada de la
     * reconciliación.
     */
    function isEnfermeriaImportCandidate(patient) {
        if (!patient) return false;
        if (patient.origen_solicitud === 'enfermeria') return true;
        if (patient.source_type === 'ENFERMERIA') return true;
        return String(patient.importSource || '').toLowerCase().indexOf('enfermer') !== -1;
    }

    /**
     * Determina si un workbook tiene estructura de Enfermería / Inicio Biológico.
     */
    function isEnfermeriaInicioBiologicoWorkbook(workbook) {
        if (!workbook || !workbook.SheetNames) return false;
        for (var i = 0; i < workbook.SheetNames.length; i++) {
            var name = String(workbook.SheetNames[i] || '').trim().toUpperCase();
            if (name === 'INICIO_BIOLOGICO') return true;
        }
        return false;
    }

    /**
     * Encuentra la fila de cabecera real en la hoja INICIO_BIOLOGICO,
     * buscando la primera fila que contenga "CIP".
     */
    function findEnfermeriaHeaderRow(rows) {
        if (!Array.isArray(rows)) return -1;
        for (var i = 0; i < rows.length; i++) {
            var row = rows[i];
            if (!Array.isArray(row)) continue;
            for (var j = 0; j < row.length; j++) {
                var cell = String(row[j] || '').trim().toUpperCase();
                if (cell === 'CIP') return i;
            }
        }
        return -1;
    }

    /**
     * Convierte una fila de la hoja INICIO_BIOLOGICO (formato array)
     * en un objeto con campos mapeados según la cabecera.
     */
    function normalizeEnfermeriaInicioBiologicoRow(cells, headerMap) {
        if (!Array.isArray(cells) || !headerMap) return null;
        var cip = String(cells[headerMap.cip] || '').trim();
        if (!cip) return null;

        return {
            cip_demo_o_hash: cip,
            paciente_nombre: headerMap.paciente !== undefined ? String(cells[headerMap.paciente] || '').trim() : '',
            servicio_origen: headerMap.servicio !== undefined ? String(cells[headerMap.servicio] || '').trim() : '',
            patologia_indicacion: headerMap.patologia !== undefined ? String(cells[headerMap.patologia] || '').trim() : '',
            farmaco_solicitado: headerMap.farmaco !== undefined ? String(cells[headerMap.farmaco] || '').trim() : '',
            analitica_estado: headerMap.analitica !== undefined ? String(cells[headerMap.analitica] || '').trim() : '',
            mantoux_estado: headerMap.mantoux !== undefined ? String(cells[headerMap.mantoux] || '').trim() : '',
            igra_estado: headerMap.igra !== undefined ? String(cells[headerMap.igra] || '').trim() : '',
            vhb_estado: headerMap.vhb !== undefined ? String(cells[headerMap.vhb] || '').trim() : '',
            vhc_estado: headerMap.vhc !== undefined ? String(cells[headerMap.vhc] || '').trim() : '',
            vih_estado: headerMap.vih !== undefined ? String(cells[headerMap.vih] || '').trim() : '',
            medicina_preventiva_estado: headerMap.medPreventiva !== undefined ? String(cells[headerMap.medPreventiva] || '').trim() : '',
            estado_prebiologico_enfermeria: headerMap.estado !== undefined ? String(cells[headerMap.estado] || '').trim() : '',
            fecha_ok_farmacia: headerMap.fechaOk !== undefined ? String(cells[headerMap.fechaOk] || '').trim() : '',
            observaciones_prebiologico: headerMap.observacion !== undefined ? String(cells[headerMap.observacion] || '').trim() : '',
            estado: headerMap.estado !== undefined ? String(cells[headerMap.estado] || '').trim() : 'EN VIGILANCIA',
            source_type: 'ENFERMERIA',
            origen_solicitud: 'enfermeria',
            tipo_origen: 'enfermeria_inicio_biologico'
        };
    }

    /**
     * Construye un header map (índice de columna por nombre) desde la fila de cabecera.
     */
    function buildEnfermeriaHeaderMap(headerRow) {
        if (!Array.isArray(headerRow)) return null;
        var map = {};
        for (var i = 0; i < headerRow.length; i++) {
            var h = String(headerRow[i] || '').trim().toUpperCase();
            if (h === 'CIP') map.cip = i;
            else if (h === 'PACIENTE') map.paciente = i;
            else if (h === 'SERVICIO') map.servicio = i;
            else if (h === 'PATOLOGÍA' || h === 'PATOLOGIA') map.patologia = i;
            else if (h === 'FÁRMACO' || h === 'FARMACO') map.farmaco = i;
            else if (h === 'ANALÍTICA' || h === 'ANALITICA') map.analitica = i;
            else if (h === 'MANTOUX') map.mantoux = i;
            else if (h === 'IGRA') map.igra = i;
            else if (h === 'VHB') map.vhb = i;
            else if (h === 'VHC') map.vhc = i;
            else if (h === 'VIH') map.vih = i;
            else if (h === 'MED. PREVENTIVA' || h === 'MEDICINA PREVENTIVA' || h === 'MED_PREVENTIVA') map.medPreventiva = i;
            else if (h === 'ESTADO') map.estado = i;
            else if (h === 'FECHA OK') map.fechaOk = i;
            else if (h === 'OBSERVACIÓN PREBIOLÓGICO' || h === 'OBSERVACION PREBIOLOGICO' || h.indexOf('OBSERV') !== -1) map.observacion = i;
        }
        // CIP is mandatory
        if (map.cip === undefined) return null;
        return map;
    }

    /**
     * Parsea todas las filas de la hoja INICIO_BIOLOGICO.
     * Ignora filas antes de la cabecera, filas vacías y hojas no clínicas.
     */
    function parseEnfermeriaInicioBiologicoSheet(rows, sheetName) {
        var sheetNameUpper = String(sheetName || '').trim().toUpperCase();
        // Solo procesar INICIO_BIOLOGICO
        if (sheetNameUpper !== 'INICIO_BIOLOGICO') return [];

        var headerIdx = findEnfermeriaHeaderRow(rows);
        if (headerIdx < 0) return [];

        var headerRow = rows[headerIdx];
        var headerMap = buildEnfermeriaHeaderMap(headerRow);
        if (!headerMap) return [];

        var result = [];
        for (var i = headerIdx + 1; i < rows.length; i++) {
            var cells = rows[i];
            if (!Array.isArray(cells)) continue;
            // Skip empty rows
            var hasData = false;
            for (var j = 0; j < cells.length; j++) {
                if (String(cells[j] || '').trim()) { hasData = true; break; }
            }
            if (!hasData) continue;

            var normalized = normalizeEnfermeriaInicioBiologicoRow(cells, headerMap);
            if (normalized) result.push(normalized);
        }
        return result;
    }

    /* ── Enfermería v6 multisheet (WO-FH-ENFERMERIA-V6-N1) ───────────── */

    /**
     * Hojas clínicas del workbook Enfermería v6 (headers congelados en el
     * oracle: acceptance_contract_v1.json, bloque n1). El prefijo del
     * solicitud_id debe corresponder a la hoja/servicio. Hojas auxiliares
     * PANEL_ENFERMERIA / LISTAS / INSTRUCCIONES nunca son fuente clínica.
     */
    var ENFERMERIA_V6_CLINICAL_SHEETS = [
        { name: 'DERMATOLOGÍA', idPattern: /^SOL-DER-[0-9]{6}$/ },
        { name: 'REUMATOLOGÍA', idPattern: /^SOL-REU-[0-9]{6}$/ },
        { name: 'DIGESTIVO', idPattern: /^SOL-DIG-[0-9]{6}$/ }
    ];

    var ENFERMERIA_V6_REQUIRED_HEADERS = [
        'CIP', 'Patología', 'Fármaco', 'Fecha alta', 'Analítica', 'Mantoux', 'IGRA', 'VHB', 'VHC', 'VIH',
        'Med. Preventiva', 'Apto para iniciar desde', 'Estado', 'Fecha OK', 'Observación prebiológico',
        'Servicio', 'solicitud_id'
    ];

    function enfermeriaV6Token(value) {
        return String(value || '')
            .trim()
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '')
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '');
    }

    /**
     * Devuelve la definición de hoja clínica v6 para un nombre de hoja,
     * o null si la hoja no es clínica v6.
     */
    function getEnfermeriaV6SheetDefinition(sheetName) {
        var token = enfermeriaV6Token(sheetName);
        for (var i = 0; i < ENFERMERIA_V6_CLINICAL_SHEETS.length; i++) {
            if (enfermeriaV6Token(ENFERMERIA_V6_CLINICAL_SHEETS[i].name) === token) {
                return ENFERMERIA_V6_CLINICAL_SHEETS[i];
            }
        }
        return null;
    }

    /**
     * Resuelve en una única pasada las hojas físicas del workbook a los
     * servicios clínicos canónicos v6 (DERMATOLOGÍA, REUMATOLOGÍA, DIGESTIVO).
     * Política cerrada de aliases: una hoja física es clínica v6 si y solo si
     * su token (ver enfermeriaV6Token: mayúsculas/minúsculas, acentos,
     * espacios y puntuación) coincide con el token del nombre canónico del
     * servicio; no se aceptan coincidencias por substring, prefijo, sufijo ni
     * aproximadas. Si dos hojas físicas colapsan en el mismo servicio se
     * rechaza el workbook (status 'ambiguous'); si falta algún servicio se
     * devuelve status 'incomplete'; en otro caso devuelve el mapa servicio
     * canónico -> nombre físico de hoja.
     */
    function resolveEnfermeriaV6ClinicalSheets(workbook) {
        if (!workbook || !Array.isArray(workbook.SheetNames)) {
            return { ok: false, status: 'incomplete', reason: 'Workbook vacío o sin hojas.' };
        }
        var resolved = {};
        for (var i = 0; i < workbook.SheetNames.length; i++) {
            var physicalName = workbook.SheetNames[i];
            var definition = getEnfermeriaV6SheetDefinition(physicalName);
            if (!definition) continue;
            var canonical = definition.name;
            if (resolved[canonical]) {
                return {
                    ok: false,
                    status: 'ambiguous',
                    reason: 'Dos hojas físicas resuelven al mismo servicio ' + canonical + ': "' + resolved[canonical] + '" y "' + physicalName + '".'
                };
            }
            resolved[canonical] = physicalName;
        }
        for (var j = 0; j < ENFERMERIA_V6_CLINICAL_SHEETS.length; j++) {
            var serviceName = ENFERMERIA_V6_CLINICAL_SHEETS[j].name;
            if (!resolved[serviceName]) {
                return { ok: false, status: 'incomplete', reason: 'Falta la hoja clínica ' + serviceName + '.' };
            }
        }
        return { ok: true, sheets: resolved };
    }

    /**
     * Reconoce un workbook Enfermería v6: debe contener las tres hojas
     * clínicas DERMATOLOGÍA, REUMATOLOGÍA y DIGESTIVO. Usa la misma única
     * resolución que parseWorkbook (resolveEnfermeriaV6ClinicalSheets), sin
     * una segunda pasada de matching.
     */
    function isEnfermeriaV6Workbook(workbook) {
        return resolveEnfermeriaV6ClinicalSheets(workbook).ok;
    }

    function getEnfermeriaV6ClinicalSheetNames() {
        return ENFERMERIA_V6_CLINICAL_SHEETS.map(function (sheet) { return sheet.name; });
    }

    /**
     * Encuentra la fila de cabecera de una hoja clínica v6 (misma regla
     * legacy: primera fila que contiene una celda exacta "CIP").
     */
    function findEnfermeriaV6HeaderRow(rows) {
        return findEnfermeriaHeaderRow(rows);
    }

    /**
     * Devuelve los headers congelados ausentes en la fila de cabecera de una
     * hoja clínica v6.
     */
    function missingEnfermeriaV6RequiredHeaders(headerRow) {
        if (!Array.isArray(headerRow)) return ENFERMERIA_V6_REQUIRED_HEADERS.slice();
        var tokens = {};
        for (var i = 0; i < headerRow.length; i++) {
            var token = enfermeriaV6Token(headerRow[i]);
            if (token) tokens[token] = true;
        }
        return ENFERMERIA_V6_REQUIRED_HEADERS.filter(function (header) {
            return !tokens[enfermeriaV6Token(header)];
        });
    }

    /**
     * Construye el header map v6. Requiere CIP y solicitud_id; los demás
     * headers congelados se validan aparte.
     */
    const CABECERA_ENF11 = ['CIP', 'Patología', 'Fármaco', 'Fecha inclusión', 'Analítica', 'IGRA', 'VHB', 'VHC', 'VIH',
        'Varicela', 'Parotiditis', 'Sarampión', 'Rubéola', 'Herpes zóster', 'Med. Preventiva / AP / Estado vacunal',
        'Apto para iniciar desde', 'Estado', 'Fecha OK proceso', 'Observación prebiológico',
        'Motivo de vigilancia o bloqueo', 'Servicio', 'solicitud_id'];
    const CAMPOS_ENF11 = ['cip_demo_o_hash', 'patologia_indicacion', 'farmaco_solicitado', 'fecha_inclusion',
        'analitica_estado', 'igra_estado', 'vhb_estado', 'vhc_estado', 'vih_estado', 'varicela', 'parotiditis',
        'sarampion', 'rubeola', 'herpes_zoster', 'estado_vacunal', 'apto_iniciar_desde',
        'estado_prebiologico_enfermeria', 'fecha_ok_proceso', 'observaciones_prebiologico', 'motivo_vigilancia',
        'servicio_origen', 'solicitud_id'];

    function fechaLibroEnf(value) {
        if (value == null || value === '') return '';
        if (typeof value === 'number' && Number.isInteger(value) && value > 60 && value <= 2958465) {
            return new Date((value - 25569) * 86400000).toISOString().slice(0, 10);
        }
        const text = String(value).trim();
        const iso = text.replace(/^(\d\d)\/(\d\d)\/(\d{4})$/, '$3-$2-$1');
        if (/^\d{4}-\d\d-\d\d$/.test(iso) && Number.isFinite(Date.parse(iso)) &&
            new Date(iso).toISOString().slice(0, 10) === iso) return iso;
        throw new Error('Fecha de Excel no válida. Revisa la fila antes de importarla.');
    }

    const hojasRen = ['REN_DERMATOLOGÍA','REN_REUMATOLOGÍA','REN_DIGESTIVO'];
    const camposRen = ['CIP','Fármaco','Caduca el','ID renovación','Estado','Confirmación','Fecha efectiva','Observación','Días','Control'];
    function leerRespuestasRen(workbook) {
        const hojas = workbook.SheetNames.filter(n => /^REN_/i.test(n));
        if (!hojas.length) return null;
        if (hojas.length !== 3 || hojasRen.some(n => !hojas.includes(n))) throw new Error('Revisa las tres hojas REN_ de Enfermería.');
        const ids = new Set(), respuestas = [];
        for (const hoja of hojasRen) {
            const sh = workbook.Sheets[hoja];
            if (camposRen.some((h,j) => sh[String.fromCharCode(65+j)+'5']?.v !== h)) throw new Error(hoja+' · Revisa la cabecera de la fila 5.');
            const filas = new Set(Object.keys(sh).flatMap(k => {
                const pos = /^[A-H](\d+)$/.exec(k);
                return pos && Number(pos[1]) >= 6 && (sh[k].f || String(sh[k].v ?? '').trim()) ? [Number(pos[1])] : [];
            }));
            for (const n of filas) {
                const error = m => { throw new Error(hoja+' · Fila '+n+'. '+m); };
                if (n > 1000) error('Se ha superado la capacidad de la plantilla.');
                const valores = [...'ABCDEFGH'].map(c => {
                    const x = sh[c+n];
                    if (x?.f || x?.t === 'e') error('Usa solo valores en A a H.');
                    return x?.v ?? '';
                });
                const [cip,farmaco,,id,estado,,,nota] = valores.map(x => String(x).trim());
                if (!cip || !farmaco || !id.startsWith('REN-') || ids.has(id.toUpperCase())) error('Faltan datos o el ID de renovación está duplicado.');
                ids.add(id.toUpperCase());
                const respondida = ['Renovada','No se renueva'].includes(estado);
                if (!respondida && !['Pendiente','Solicitada','Incidencia'].includes(estado)) error('Revisa el estado de la receta.');
                let caduca, confirmacion, efectiva;
                try { [caduca,confirmacion,efectiva] = [2,5,6].map(k => fechaLibroEnf(valores[k])); }
                catch (e) { error(e.message); }
                if (!caduca || respondida !== !!confirmacion || confirmacion > new Date().toLocaleDateString('sv-SE') ||
                    (efectiva && (estado !== 'Renovada' || efectiva > confirmacion))) error('Revisa las fechas de la respuesta.');
                respuestas.push({hoja,n,cip,farmaco,id,estado,nota,caduca,confirmacion,efectiva});
            }
        }
        return respuestas;
    }

    function esPlantilla11(sheet) {
        return (sheet.rows[4] || []).some(x => enfermeriaV6Token(x) === 'FECHAINCLUSION');
    }

    // El estado lo calcula el Excel de Enfermería. No evaluar fórmulas ni completar datos aquí.
    function leerEnfermeria11(sheets) {
        const rows = [], ids = new Set();
        for (const sheet of sheets) {
            const def = getEnfermeriaV6SheetDefinition(sheet.name);
            const headers = sheet.rows[4] || [];
            if (CABECERA_ENF11.some((h, j) => String(headers[j] || '').trim() !== h) ||
                headers.slice(22).some(Boolean)) throw new Error(sheet.name + ' · Se esperan las 22 columnas de Enfermería v11.1 en la fila 5.');
            function comprobarFormula(n) {
                const f = String(sheet.source['Q' + n]?.f || '').toUpperCase();
                const motivo = String(sheet.source['T' + n]?.f || '').toUpperCase();
                if (!f.includes('"NO PRECISA"') || !f.includes('"OK FARMACIA"') || f.includes('TRAS REVISIÓN') ||
                    !motivo.includes('PROFILAXIS REALIZADA') || !motivo.includes('TODAY(')) {
                    throw new Error(sheet.name + ' · Fila ' + n + '. Revisa las fórmulas de Estado y Motivo. Usa la plantilla v11.1 o posterior compatible.');
                }
            }
            comprobarFormula(6);
            for (let k = 5; k < sheet.rows.length; k++) {
                const cells = sheet.rows[k] || [];
                const n = k + 1;
                const fallo = detalle => { throw new Error(sheet.name + ' · Fila ' + n + '. ' + detalle); };
                if (!String(cells[0] ?? '').trim()) {
                    if (cells.slice(1,16).some(Boolean) || cells[21] || cells[18] || cells[17]) fallo('Completa el CIP de la solicitud.');
                    continue;
                }
                comprobarFormula(n);
                if (Array.from('ABCDEFGHIJKLMNOPQRSTUV').some(col => sheet.source[col + n]?.t === 'e')) fallo('Excel contiene errores. Recalcula y guarda el libro.');
                const row = { source_type: 'ENFERMERIA', origen_solicitud: 'enfermeria',
                    tipo_origen: 'enfermeria_v11_1', servicio_hoja: def.name };
                CAMPOS_ENF11.forEach((key, j) => { row[key] = String(cells[j] ?? '').trim(); });
                for (const col of [3,15,17]) {
                    try { row[CAMPOS_ENF11[col]] = fechaLibroEnf(cells[col]); }
                    catch (e) { fallo(CABECERA_ENF11[col] + '. ' + e.message); }
                }
                if (!def.idPattern.test(row.solicitud_id) || ids.has(row.solicitud_id)) fallo('solicitud_id ausente, duplicado o incompatible con el servicio.');
                ids.add(row.solicitud_id);
                if (enfermeriaV6Token(row.servicio_origen) !== enfermeriaV6Token(def.name)) fallo('Servicio incompatible con la hoja.');
                row.estado = row.estado_prebiologico_enfermeria;
                if (!['OK FARMACIA', 'EN VIGILANCIA', 'BLOQUEADO'].includes(row.estado) ||
                    (row.estado === 'OK FARMACIA') !== !row.motivo_vigilancia) fallo('Estado o motivo sin calcular o incoherente. Actualiza el registro y guarda en Excel.');
                if (row.estado === 'OK FARMACIA' && (!row.patologia_indicacion || !row.farmaco_solicitado ||
                    (row.farmaco_solicitado === 'OTRO / NO LISTADO' && !row.observaciones_prebiologico) ||
                    !['OK','NO PRECISA'].includes(row.analitica_estado) ||
                    !['OK prebiológico','No precisa'].includes(row.estado_vacunal) ||
                    !['NEGATIVO','NO PRECISA','POSITIVO - PROFILAXIS REALIZADA'].includes(row.igra_estado) ||
                    [row.vhb_estado,row.vhc_estado,row.vih_estado].some(v => !['NEGATIVO','NO PRECISA','POSITIVO'].includes(v) || (v === 'POSITIVO' && row.analitica_estado !== 'OK')) ||
                    row.apto_iniciar_desde > new Date().toLocaleDateString('sv-SE'))) fallo('OK incompatible con los datos actuales. Recalcula y revisa el Excel de Enfermería.');
                rows.push(row);
            }
        }
        return {ok:true, rows:rows};
    }

    function classifyEnfermeriaState(patient) {
        /* Issue #367 (N3): la resolución de reconciliación por solicitud_id
           gana sobre el estado Enfermería crudo solo cuando existe identidad
           y un terminal FH explícito. PENDING_FH y LEGACY_NO_ID mantienen el
           grupo pendiente existente. EN VIGILANCIA / BLOQUEADO se leen del
           Excel y el Hub nunca los recalcula (una incidencia de reconciliación
           se muestra dentro del grupo propio, nunca como validada). */
        var rec = patient && patient.reconciliacion_fh;
        if (rec && rec.reconciliable) {
            if (rec.estado === 'READY_TO_CITE') return 'listo_para_citar';
            if (rec.estado === 'DENIED_DO_NOT_CITE') return 'denegado';
            if (rec.estado === 'RECONCILIATION_CONFLICT') return 'conflicto';
        }
        var hasPrebiologicoState = patient && Object.prototype.hasOwnProperty.call(patient, 'estado_prebiologico_enfermeria');
        var explicitState = hasPrebiologicoState ? patient.estado_prebiologico_enfermeria : (patient && patient.estado);
        var normalized = String(explicitState || '').trim().toUpperCase().replace(/\s+/g, '_');
        if (normalized === 'OK_FARMACIA') return 'ok_farmacia';
        if (normalized === 'EN_VIGILANCIA') return 'en_vigilancia';
        if (normalized === 'BLOQUEADO') return 'bloqueado';
        return 'sin_clasificar';
    }

    function buildEnfermeriaV6HeaderMap(headerRow) {
        if (!Array.isArray(headerRow)) return null;
        var map = {};
        for (var i = 0; i < headerRow.length; i++) {
            var t = enfermeriaV6Token(headerRow[i]);
            if (t === 'CIP') map.cip = i;
            else if (t === 'PACIENTE') map.paciente = i;
            else if (t === 'SERVICIO') map.servicio = i;
            else if (t === 'PATOLOGIA') map.patologia = i;
            else if (t === 'FARMACO') map.farmaco = i;
            else if (t === 'FECHAALTA') map.fechaAlta = i;
            else if (t === 'ANALITICA') map.analitica = i;
            else if (t === 'MANTOUX') map.mantoux = i;
            else if (t === 'IGRA') map.igra = i;
            else if (t === 'VHB') map.vhb = i;
            else if (t === 'VHC') map.vhc = i;
            else if (t === 'VIH') map.vih = i;
            else if (t === 'MEDPREVENTIVA' || t === 'MEDICINAPREVENTIVA') map.medPreventiva = i;
            else if (t === 'APTOPARAINICIARDESDE') map.aptoDesde = i;
            else if (t === 'ESTADO') map.estado = i;
            else if (t === 'FECHAOK') map.fechaOk = i;
            else if (t === 'OBSERVACIONPREBIOLOGICO') map.observacion = i;
            else if (t === 'SOLICITUDID') map.solicitudId = i;
        }
        if (map.cip === undefined || map.solicitudId === undefined) return null;
        return map;
    }

    /**
     * Normaliza una fila clínica v6. Devuelve null para filas sin CIP
     * (no clínicas/vacías: no crean solicitudes aunque contengan fórmulas o
     * formatos).
     */
    function normalizeEnfermeriaV6Row(cells, headerMap, sheetDefinition) {
        if (typeof sheetDefinition === 'string') sheetDefinition = getEnfermeriaV6SheetDefinition(sheetDefinition);
        if (!Array.isArray(cells) || !headerMap || !sheetDefinition) return null;
        var cip = String(cells[headerMap.cip] || '').trim();
        if (!cip) return null;

        var cellValue = function (key) {
            return headerMap[key] !== undefined ? String(cells[headerMap[key]] || '').trim() : '';
        };

        /* N4: el Servicio se lee tal cual de la columna congelada. Ya NO se
           sustituye por el nombre de la hoja: la coherencia hoja/Servicio se
           valida fail-closed en collectEnfermeriaV6Candidates y la ausencia
           nunca se autocorrige. */
        return {
            solicitud_id: cellValue('solicitudId'),
            cip_demo_o_hash: cip,
            paciente_nombre: cellValue('paciente'),
            servicio_origen: cellValue('servicio'),
            servicio_hoja: sheetDefinition.name,
            patologia_indicacion: cellValue('patologia'),
            farmaco_solicitado: cellValue('farmaco'),
            fecha_alta: cellValue('fechaAlta'),
            analitica_estado: cellValue('analitica'),
            mantoux_estado: cellValue('mantoux'),
            igra_estado: cellValue('igra'),
            vhb_estado: cellValue('vhb'),
            vhc_estado: cellValue('vhc'),
            vih_estado: cellValue('vih'),
            medicina_preventiva_estado: cellValue('medPreventiva'),
            apto_iniciar_desde: cellValue('aptoDesde'),
            estado_prebiologico_enfermeria: cellValue('estado'),
            fecha_ok_farmacia: cellValue('fechaOk'),
            observaciones_prebiologico: cellValue('observacion'),
            estado: cellValue('estado'),
            source_type: 'ENFERMERIA',
            origen_solicitud: 'enfermeria',
            tipo_origen: 'enfermeria_v6_multisheet'
        };
    }

    /**
     * Parsea una hoja clínica v6 (Dermatología / Reumatología / Digestivo).
     * Cualquier otra hoja (incluidas PANEL_ENFERMERIA, LISTAS,
     * INSTRUCCIONES) devuelve []. La validación de identidad (solicitud_id)
     * se realiza a nivel de workbook en collectEnfermeriaV6Candidates.
     */
    function parseEnfermeriaV6Sheet(rows, sheetName) {
        var sheetDefinition = getEnfermeriaV6SheetDefinition(sheetName);
        if (!sheetDefinition) return [];

        var headerIdx = findEnfermeriaV6HeaderRow(rows);
        if (headerIdx < 0) return [];

        var headerMap = buildEnfermeriaV6HeaderMap(rows[headerIdx]);
        if (!headerMap) return [];

        var result = [];
        for (var i = headerIdx + 1; i < rows.length; i++) {
            var cells = rows[i];
            if (!Array.isArray(cells)) continue;
            var hasData = false;
            for (var j = 0; j < cells.length; j++) {
                if (String(cells[j] || '').trim()) { hasData = true; break; }
            }
            if (!hasData) continue;

            var normalized = normalizeEnfermeriaV6Row(cells, headerMap, sheetDefinition);
            if (normalized) result.push(normalized);
        }
        return result;
    }

    /**
     * Une y valida las tres hojas clínicas v6.
     * sheetsRaw: [{ name, rows }] (filas tipo array por hoja).
     * Devuelve { ok: true, rows } o { ok: false, reason }.
     * Cualquier fila clínica (CIP no vacío) con solicitud_id ausente,
     * malformado o con prefijo incorrecto, o cualquier solicitud_id
     * duplicado entre hojas, rechaza la importación completa.
     */
    function collectEnfermeriaV6Candidates(sheetsRaw) {
        var rows = [];
        var seenIds = {};
        for (var i = 0; i < ENFERMERIA_V6_CLINICAL_SHEETS.length; i++) {
            var sheetDefinition = ENFERMERIA_V6_CLINICAL_SHEETS[i];
            var sheetRaw = null;
            for (var j = 0; sheetsRaw && j < sheetsRaw.length; j++) {
                if (getEnfermeriaV6SheetDefinition(sheetsRaw[j] && sheetsRaw[j].name) === sheetDefinition) {
                    sheetRaw = sheetsRaw[j];
                    break;
                }
            }
            if (!sheetRaw) {
                return { ok: false, reason: 'Falta la hoja clínica "' + sheetDefinition.name + '".' };
            }

            var headerIdx = findEnfermeriaV6HeaderRow(sheetRaw.rows);
            if (headerIdx < 0) {
                return { ok: false, reason: 'La hoja "' + sheetDefinition.name + '" no contiene cabecera (se esperaba columna CIP).' };
            }

            var missingHeaders = missingEnfermeriaV6RequiredHeaders(sheetRaw.rows[headerIdx]);
            if (missingHeaders.length > 0) {
                return { ok: false, reason: 'La hoja "' + sheetDefinition.name + '" no contiene los encabezados congelados; faltan: ' + missingHeaders.join(', ') + '.' };
            }

            var headerMap = buildEnfermeriaV6HeaderMap(sheetRaw.rows[headerIdx]);
            if (!headerMap) {
                return { ok: false, reason: 'La hoja "' + sheetDefinition.name + '" no contiene solicitud_id.' };
            }

            for (var k = headerIdx + 1; k < sheetRaw.rows.length; k++) {
                var cells = sheetRaw.rows[k];
                if (!Array.isArray(cells)) continue;
                var hasData = false;
                for (var c = 0; c < cells.length; c++) {
                    if (String(cells[c] || '').trim()) { hasData = true; break; }
                }
                if (!hasData) continue;

                var normalized = normalizeEnfermeriaV6Row(cells, headerMap, sheetDefinition);
                // Fila sin CIP: no clínica/vacía, no crea solicitud.
                if (!normalized) continue;

                var solicitudId = normalized.solicitud_id;
                if (!solicitudId || typeof solicitudId !== 'string' || !sheetDefinition.idPattern.test(solicitudId)) {
                    return { ok: false, reason: 'SOLICITUD_ID ausente, malformado o con prefijo incorrecto en hoja "' + sheetDefinition.name + '", fila ' + (k + 1) + ': se esperaba un identificador que cumpla ' + sheetDefinition.idPattern.toString() + '.' };
                }
                /* N4: coherencia hoja/Servicio fail-closed. La columna
                   Servicio congelada debe nombrar la misma hoja clínica de
                   procedencia; ausente o incoherente rechaza la importación
                   completa (sin autocorrección). El prefijo del solicitud_id
                   ya se valida contra la hoja arriba (oracle n1: id_patterns). */
                var servicioCell = headerMap.servicio !== undefined ? String(cells[headerMap.servicio] || '').trim() : '';
                if (!servicioCell || enfermeriaV6Token(servicioCell) !== enfermeriaV6Token(sheetDefinition.name)) {
                    return { ok: false, reason: 'SERVICIO ausente o incoherente con la hoja "' + sheetDefinition.name + '", fila ' + (k + 1) + ': se leyó "' + (servicioCell || '(vacío)') + '", se esperaba el servicio de la hoja clínica de procedencia; no se autocorrige.' };
                }
                if (seenIds.hasOwnProperty(solicitudId)) {
                    return { ok: false, reason: 'SOLICITUD_ID duplicado "' + solicitudId + '" (hoja "' + sheetDefinition.name + '", fila ' + (k + 1) + '). Ningún solicitud_id puede repetirse entre las hojas clínicas.' };
                }
                seenIds[solicitudId] = true;
                rows.push(normalized);
            }
        }
        return { ok: true, rows: rows };
    }

    function buildImportedPatientCandidate(row, mapping, sourceLabel, rowIndex) {
        if (!row || !mapping || !mapping.cip) return null;
        var cip = String(row[mapping.cip] || '').trim();
        if (!cip) return null;
        var servicioRaw = mapping.servicio ? String(row[mapping.servicio] || '').trim() : '';
        var servicioSlug = slugifyService(servicioRaw);
        var candidate = {
            nombre: mapping.nombre ? String(row[mapping.nombre] || '').trim() || ('Paciente importado ' + cip) : ('Paciente importado ' + cip),
            /* #1119: solo el nombre importado de verdad; el relleno visible se queda en `nombre`. */
            nombreReal: mapping.nombre ? String(row[mapping.nombre] || '').trim() : '',
            cip: cip,
            edad: '',
            sexo: '',
            servicio: servicioRaw || sourceLabel,
            servicioSlug: servicioSlug,
            patologia: mapping.patologia ? String(row[mapping.patologia] || '').trim() : '',
            farmaco: mapping.farmaco ? String(row[mapping.farmaco] || '').trim() : '',
            dosis: mapping.dosis ? String(row[mapping.dosis] || '').trim() : '',
            pauta: mapping.pauta ? String(row[mapping.pauta] || '').trim() : '',
            via: mapping.via ? String(row[mapping.via] || '').trim() : '',
            estado: 'pending',
            estadoLabel: 'Pendiente',
            fechaSolicitud: mapping.fecha ? String(row[mapping.fecha] || '').trim() : '',
            ultimaSolicitud: mapping.fecha ? String(row[mapping.fecha] || '').trim() : '',
            analitica: 'Datos importados desde Excel ' + sourceLabel + '. Pendiente de mapeo clínico detallado.',
            scores: 'Pendiente de mapeo desde Excel importado.',
            ultimaVisita: '—',
            adherencia: 'Sin registro',
            efectosAdversos: 'Sin registro',
            proms: 'Sin registro',
            primeraVisita: '',
            seguimiento: 'Pendiente de revisión',
            motivoClinico: mapping.patologia ? String(row[mapping.patologia] || '').trim() : '',
            principioActivo: mapping.principioActivo ? String(row[mapping.principioActivo] || '').trim() : '',
            importSource: sourceLabel === 'Enfermería' ? 'Excel Enfermería' : (sourceLabel === 'Farmacia' ? 'Excel Farmacia' : sourceLabel),
            importRowIndex: rowIndex
        };

        // Determinar estado del registro según origen y campos FH
        var sourceStr = String(sourceLabel || '').toLowerCase();
        var esFarmacia = sourceStr === 'farmacia';
        var esEnfermeria = sourceStr === 'enfermería' || sourceStr === 'enfermeria';
        var tipoActo = mapping.tipoActoFH ? String(row[mapping.tipoActoFH] || '').trim().toLowerCase() : '';
        var valResultado = mapping.resultadoValidacion ? String(row[mapping.resultadoValidacion] || '').trim().toLowerCase() : '';
        var estReg = mapping.estadoRegistro ? String(row[mapping.estadoRegistro] || '').trim().toLowerCase() : '';
        var estLinea = mapping.estadoLinea ? String(row[mapping.estadoLinea] || '').trim().toLowerCase() : '';
        var tipoRel = mapping.tipoRelacion ? String(row[mapping.tipoRelacion] || '').trim().toLowerCase() : '';

        if (esFarmacia) {
            // Acto farmacéutico de Farmacia: NO es pendiente por defecto
            // Solo marcar como pendiente si explícitamente indicado
            if (valResultado === 'pendiente' && estReg === 'pendiente_revision') {
                candidate.estado = 'pending';
                candidate.estadoLabel = 'Pendiente de revisión';
            } else {
                candidate.estado = 'completado';
                candidate.estadoLabel = 'Acto Farmacia';
                // Añadir matiz según tipo_acto_fh
                if (tipoActo === 'validacion_inicial') {
                    candidate.estadoLabel = 'Validación registrada';
                } else if (tipoActo === 'primera_visita') {
                    candidate.estadoLabel = 'Primera visita';
                } else if (tipoActo === 'seguimiento') {
                    candidate.estadoLabel = 'Seguimiento';
                } else if (tipoActo === 'suspension') {
                    candidate.estadoLabel = 'Suspensión';
                } else if (tipoActo === 'nueva_validacion_cambio' || tipoActo === 'nueva_validacion_adicion') {
                    candidate.estadoLabel = 'Nueva validación tramitada';
                }
            }
            // Marcar tipo_acto_fh en el paciente si fue reconocido
            if (tipoActo) candidate.tipo_acto_fh = tipoActo;
            /* Issue #366 read-side compatibility: legacy explicit value
               "rechazado" is accepted ONLY as an alias of "denegado";
               no new category, no inference from estado_registro. */
            if (valResultado === 'rechazado') valResultado = 'denegado';
            if (valResultado) candidate.resultado_validacion = valResultado;
            if (estReg) candidate.estado_registro = estReg;
            if (estLinea) candidate.estado_linea = estLinea;
            if (tipoRel) candidate.tipo_relacion = tipoRel;
            // Históricos/concomitantes nunca son pendientes
            if (estLinea === 'historico' || estLinea === 'suspendido' || estLinea === 'finalizado') {
                candidate.estado = 'completado';
                candidate.estadoLabel = 'Histórico';
            }
            if (tipoRel === 'concomitante') {
                candidate.estado = 'completado';
                candidate.estadoLabel = 'Concomitante';
            }
            /* Issue #366: preserve the external request identity and the
               service/sheet provenance exactly as read. Identity only:
               reading never implies resolution (N3 gates on validation
               rows via tipo_acto_fh). */
            if (row.solicitud_id) candidate.solicitud_id = String(row.solicitud_id).trim();
            if (row.servicio_hoja) candidate.servicio_hoja = String(row.servicio_hoja).trim();
        } else if (esEnfermeria) {
            // Enfermería: conservar estado prebiológico del adaptador
            // El adaptador ya estableció estado (OK FARMACIA, EN VIGILANCIA, BLOQUEADO)
            var estadoEnfermeria = String(row.estado || '').trim().toUpperCase();
            var estadoLabelEnfermeria = estadoEnfermeria;
            if (estadoEnfermeria === 'OK FARMACIA' || estadoEnfermeria === 'OK_FARMACIA') {
                candidate.estado = 'ok_farmacia';
                candidate.estadoLabel = 'OK Farmacia';
            } else if (estadoEnfermeria === 'EN VIGILANCIA' || estadoEnfermeria === 'EN_VIGILANCIA') {
                candidate.estado = 'en_vigilancia';
                candidate.estadoLabel = 'En vigilancia';
            } else if (estadoEnfermeria === 'BLOQUEADO') {
                candidate.estado = 'bloqueado';
                candidate.estadoLabel = 'Bloqueado';
            } else {
                candidate.estado = 'pending';
                candidate.estadoLabel = 'Pendiente';
            }
            // Preservar campos enriquecidos del adaptador
            candidate.source_type = 'ENFERMERIA';
            candidate.origen_solicitud = 'enfermeria';
            candidate.tipo_origen = 'enfermeria_inicio_biologico';
            // Mapear campos prebiológicos si el adaptador los cargó
            if (row.analitica_estado) candidate.analitica_estado = row.analitica_estado;
            if (row.mantoux_estado) candidate.mantoux_estado = row.mantoux_estado;
            if (row.igra_estado) candidate.igra_estado = row.igra_estado;
            if (row.vhb_estado) candidate.vhb_estado = row.vhb_estado;
            if (row.vhc_estado) candidate.vhc_estado = row.vhc_estado;
            if (row.vih_estado) candidate.vih_estado = row.vih_estado;
            if (row.medicina_preventiva_estado) candidate.medicina_preventiva_estado = row.medicina_preventiva_estado;
            if (row.estado_prebiologico_enfermeria) candidate.estado_prebiologico_enfermeria = row.estado_prebiologico_enfermeria;
            if (row.fecha_ok_farmacia) candidate.fecha_ok_farmacia = row.fecha_ok_farmacia;
            if (row.observaciones_prebiologico) candidate.observaciones_prebiologico = row.observaciones_prebiologico;
            // Enfermería v6: identidad técnica y campos adicionales
            if (row.solicitud_id) candidate.solicitud_id = String(row.solicitud_id).trim();
            if (row.fecha_alta) candidate.fecha_alta = String(row.fecha_alta).trim();
            if (row.apto_iniciar_desde) candidate.apto_iniciar_desde = String(row.apto_iniciar_desde).trim();
            if (row.servicio_hoja) candidate.servicio_hoja = String(row.servicio_hoja).trim();
            if (row.tipo_origen === 'enfermeria_v6_multisheet') candidate.tipo_origen = 'enfermeria_v6_multisheet';
            if (row.tipo_origen === 'enfermeria_v11_1') {
                candidate.tipo_origen = row.tipo_origen;
                CAMPOS_ENF11.forEach(key => { candidate[key] = row[key]; });
                candidate.fechaSolicitud = candidate.ultimaSolicitud = '';
            }

        } else {
            // Enfermería u otro origen: comportamiento legacy (pending por defecto)
            candidate.estado = 'pending';
            candidate.estadoLabel = 'Pendiente';
        }

        // Conservar marca_comercial y principio_activo reconocidos
        if (mapping.marcaComercial) {
            candidate.marca_comercial = String(row[mapping.marcaComercial] || '').trim();
        }
        if (mapping.principioActivo) {
            candidate.principio_activo_import = String(row[mapping.principioActivo] || '').trim();
        }

        // Normalizar pauta importada manteniendo compatibilidad legacy
        var rawPauta = candidate.pauta;
        var pautaEstruct = normalizePautaString(rawPauta);
        if (pautaEstruct) {
            if (pautaEstruct.pauta_codigo === 'OTRO' && pautaEstruct.pauta_otro_texto) {
                candidate.pauta = pautaEstruct.pauta_otro_texto;
            } else {
                candidate.pauta = pautaEstruct.pauta_label || rawPauta;
            }
            candidate.pauta_estructurada = pautaEstruct;
            candidate.pauta_codigo = pautaEstruct.pauta_codigo;
            candidate.pauta_label = pautaEstruct.pauta_label;
            candidate.pauta_intervalo_dias = pautaEstruct.pauta_intervalo_dias;
            candidate.pauta_unidad = pautaEstruct.pauta_unidad;
            candidate.pauta_otro_texto = pautaEstruct.pauta_otro_texto;
        }

        // Enriquecer con datos prebiológicos estructurados
        var analiticaEstruct = buildAnaliticaEstructFromImport(row, mapping);
        if (analiticaEstruct) {
            candidate.analiticaEstruct = analiticaEstruct;
        }

        // Vacunación estructurada (si hay datos específicos)
        if (mapping.vacunacion) {
            var vacRev = getFirstValue(row, ["vacunacionRevisada", "vacunacion_revisada"]);
            var vacOK = getFirstValue(row, ["vacunacionOK", "vacunacion_ok"]);
            var vacPend = getFirstValue(row, ["vacunasPendientes", "vacunas_pendientes"]);
            var vacObs = getFirstValue(row, ["vacunacionObservaciones", "vacunacion_observaciones"]);
            if (vacRev !== undefined || vacOK !== undefined || vacPend !== undefined || vacObs !== undefined) {
                candidate.vacunacion = {};
                if (vacRev !== undefined) candidate.vacunacion.revisada = normalizeBooleanLike(vacRev);
                if (vacOK !== undefined) candidate.vacunacion.ok = normalizeBooleanLike(vacOK);
                if (vacPend !== undefined) candidate.vacunacion.pendientes = String(vacPend).trim();
                if (vacObs !== undefined) candidate.vacunacion.observaciones = String(vacObs).trim();
            }
        }

        // Medicina preventiva
        if (mapping.medicinaPreventiva) {
            var medPrev = getFirstValue(row, IMPORT_FIELD_ALIASES.medicinaPreventiva);
            if (medPrev !== undefined) {
                candidate.medicinaPreventiva = normalizeBooleanLike(medPrev);
            }
        }

        // Conservar rawImport
        candidate.rawImport = Object.assign({}, row);

        return candidate;
    }

    /* N4: el dataset importado deja de ser un handoff de un solo uso. Se
       conserva en sessionStorage (clave por tipo) durante la sesión de la
       pestaña para que la página destino (Inicio → Validación) resuelva el
       paciente importado con su identidad completa. La sobreescritura ocurre
       al importar otro Excel y el descarte explícito sigue en
       clearTransientPatientImports. El formato bridge_v2_raw no usa esta
       clave: desde #1139 su copia va aparte (HubClinico_LibroFarmacia, ver
       guardarLibroCompartido) y el modelo sigue en runtime_memory. */
    function persistImportedDataset(kind, dataset) {
        if (!dataset || dataset.format === 'farmacia_bridge_v2_raw') return false;
        try {
            return safeSetSessionStorage(IMPORT_STORAGE_KEYS[kind], JSON.stringify(dataset));
        } catch (err) {
            return false;
        }
    }

    function readImportedDataset(kind) {
        var raw = safeGetSessionStorage(IMPORT_STORAGE_KEYS[kind]);
        var dataset;
        if (!raw) {
            var fallback = SESSION_STORAGE_FALLBACK[kind];
            if (fallback) dataset = fallback;
        } else {
            dataset = safeParseJson(raw);
        }
        /* N4: la clave ya NO se borra tras la primera lectura. Un dataset
           persistido resuelve de nuevo en la página destino; sin dataset
           persistido no hay resolución (falla cerrado, sin heurísticas).
           Excepción bridge_v2_raw: ese formato nunca persiste ni resucita
           (runtime memory con regla existente), así que su clave residual se
           elimina igual que antes. */
        if (kind === 'farmacia' && dataset && dataset.format === 'farmacia_bridge_v2_raw') {
            safeRemoveSessionStorage(IMPORT_STORAGE_KEYS[kind]);
            delete SESSION_STORAGE_FALLBACK[kind];
            return null;
        }
        return dataset || null;
    }

    function getImportedPatientByCip(cip) {
        if (!cip) return null;
        var normalizedTarget = String(cip).trim().toUpperCase();
        var kinds = Object.keys(IMPORT_STORAGE_KEYS);
        for (var i = 0; i < kinds.length; i++) {
            var dataset = readImportedDataset(kinds[i]);
            if (!dataset || !Array.isArray(dataset.rows)) continue;
            for (var j = 0; j < dataset.rows.length; j++) {
                var candidate = buildImportedPatientCandidate(dataset.rows[j], dataset.mappedFields || {}, dataset.sourceLabel || kinds[i], j);
                if (candidate && String(candidate.cip).trim().toUpperCase() === normalizedTarget) return candidate;
            }
        }
        return null;
    }


    function patientSourcePriority(patient) {
        var source = String((patient && patient.importSource) || 'demo').toLowerCase();
        if (source.indexOf('farmacia') !== -1) return 3;
        if (source.indexOf('enfermer') !== -1) return 2;
        return 1;
    }

    function isBlankValue(value) {
        return value === null || value === undefined || String(value).trim() === '' || String(value).trim() == '—';
    }

    function mergePatientRecord(basePatient, overlayPatient) {
        var merged = Object.assign({}, basePatient || {});
        Object.keys(overlayPatient || {}).forEach(function (key) {
            var overlayValue = overlayPatient[key];
            if (!isBlankValue(overlayValue)) {
                merged[key] = overlayValue;
            } else if (!(key in merged)) {
                merged[key] = overlayValue;
            }
        });
        if (!merged.importSource) merged.importSource = 'demo';
        if (!merged.estado) merged.estado = 'pending';
        if (!merged.estadoLabel) {
            merged.estadoLabel = merged.estado === 'pending' ? 'Pendiente' : (merged.estado === 'validated' ? 'Validado' : (merged.estado === 'followup' ? 'En seguimiento' : 'Pendiente'));
        }

        // Normalizar/preservar pauta estructurada y su representación legacy
        var pautasCatalog = (typeof window !== 'undefined' && window.FarmaciaPautasCatalog) ? window.FarmaciaPautasCatalog : null;
        if (merged.pauta_estructurada) {
            if (pautasCatalog && typeof pautasCatalog.getLegacyPautaLabel === 'function') {
                merged.pauta = pautasCatalog.getLegacyPautaLabel(merged.pauta_estructurada);
            }
        } else if (merged.pauta) {
            var derivedPautaEstruct = normalizePautaString(merged.pauta);
            if (derivedPautaEstruct) {
                merged.pauta_estructurada = derivedPautaEstruct;
                if (pautasCatalog && typeof pautasCatalog.getLegacyPautaLabel === 'function') {
                    merged.pauta = pautasCatalog.getLegacyPautaLabel(derivedPautaEstruct);
                }
            }
        }

        return merged;
    }

    function getAvailablePatients() {
        var mergedByCip = {};
        var ordered = [];
        var orderedMergeKeys = [];

        Object.keys(patients).forEach(function (cip) {
            var demo = Object.assign({ importSource: 'demo' }, patients[cip]);
            /* #1119: el nombre sintético del paciente de demostración es su nombre real. */
            if (typeof demo.nombreReal === 'undefined' && typeof demo.nombre === 'string') demo.nombreReal = demo.nombre;
            var base = mergePatientRecord({}, demo);
            mergedByCip[cip] = base;
            ordered.push(base);
            orderedMergeKeys.push(cip);
        });

        var importedPatients = [];
        if (window.FarmaciaDataImports && window.FarmaciaDataImports.getImportedPatients) {
            importedPatients = window.FarmaciaDataImports.getImportedPatients();
        }

        /* Issue #367 (N3): reconciliación determinista por solicitud_id entre
           las dos fuentes activas. Se recalcula en cada lectura a partir de
           los candidatos importados actuales: order-independent y sin estado
           visual stale. */
        // El libro de 168 no expone filas planas. Conciliar por solicitud, nunca por CIP.
        var pharmacyActs = importedPatients.filter(isPharmacyAct);
        var book = window.FarmaciaDataImports?.getBridgeReadModel?.();
        if (book?.metadata?.continuity_demo) {
            pharmacyActs = [];
            var results = new Map([['pending', 'pendiente'], ['validated', 'validado'], ['denied', 'denegado']]);
            book.events.forEach(function (event) {
                if (event.event_type !== 'pharmacy_validation') return;
                var row = event.rows[0].canonical_row;
                if (row.event_status !== 'recorded' || !row.request_id || !results.has(row.validation_result)) return;
                pharmacyActs.push({ importSource: 'Farmacia', solicitud_id: row.request_id, filaContinuidad: row,
                    tipo_acto_fh: 'validacion_inicial', resultado_validacion: results.get(row.validation_result) });
            });
        }
        var reconciliationBySid = {};
        reconcileEnfermeriaSolicitudes(
            importedPatients.filter(isEnfermeriaImportCandidate),
            pharmacyActs
        ).forEach(function (item) {
            if (item && item.solicitud_id) {
                reconciliationBySid[item.solicitud_id.toUpperCase()] = item;
            }
        });

        importedPatients.forEach(function (patient) {
            if (!patient || !patient.cip) return;
            var cip = String(patient.cip).trim();
            var normalized = mergePatientRecord({}, patient);
            /* Issue #367: una solicitud v6 con solicitud_id válido se mantiene
               independiente por identidad: misma CIP con solicitudes distintas
               NO se fusiona ni colapsa. */
            var v6Sid = ['enfermeria_v6_multisheet', 'enfermeria_v11_1'].includes(patient.tipo_origen) && patient.solicitud_id
                ? String(patient.solicitud_id).trim() : '';
            if (v6Sid) {
                normalized.reconciliacion_fh = reconciliationBySid[v6Sid.toUpperCase()] || null;
                cip = 'SID:' + v6Sid.toUpperCase();
            }
            var existing = mergedByCip[cip];
            if (!existing) {
                mergedByCip[cip] = normalized;
                ordered.push(normalized);
                orderedMergeKeys.push(cip);
                return;
            }
            if (patientSourcePriority(normalized) >= patientSourcePriority(existing)) {
                mergedByCip[cip] = mergePatientRecord(existing, normalized);
            } else {
                mergedByCip[cip] = mergePatientRecord(normalized, existing);
            }
        });

        var runtimePatient = window.FarmaciaPatientFlowRuntime
            && typeof window.FarmaciaPatientFlowRuntime.getCurrentPatient === 'function'
            ? window.FarmaciaPatientFlowRuntime.getCurrentPatient() : null;
        if (runtimePatient && runtimePatient.cip) {
            var runtimeCip = String(runtimePatient.cip).trim();
            var runtimeExisting = mergedByCip[runtimeCip];
            var runtimeRecord = mergePatientRecord({}, runtimePatient);
            if (!runtimeExisting) {
                mergedByCip[runtimeCip] = runtimeRecord;
                ordered.push(runtimeRecord);
                orderedMergeKeys.push(runtimeCip);
            } else {
                mergedByCip[runtimeCip] = mergePatientRecord(runtimeExisting, runtimeRecord);
            }
        }

        /* La deduplicación se hace por clave de fusión (CIP, o identidad
           SID: para solicitudes v6 reconciliables), no solo por CIP, para no
           descartar solicitudes distintas del mismo CIP. */
        return orderedMergeKeys.filter(function (key, index) {
            return orderedMergeKeys.indexOf(key) === index;
        }).map(function (key) {
            return mergedByCip[key];
        }).filter(function (patient) {
            return patient && patient.cip;
        });
    }

    function isPendingValidationPatient(patient) {
        if (!patient) return false;
        // Usar el clasificador semántico WO8.1c.2
        if (typeof shouldAppearInValidationInbox === 'function') {
            return shouldAppearInValidationInbox(patient);
        }
        // Fallback legacy si el helper no está disponible
        var estado = String(patient.estado || '').trim().toLowerCase();
        var estadoLabel = String(patient.estadoLabel || '').trim().toLowerCase();
        var validacion = String(patient.estado_validacion_farmacia || '').trim().toLowerCase();
        if (estado === 'pending') return true;
        if (estadoLabel.indexOf('pend') !== -1) return true;
        if (validacion === 'pendiente') return true;
        return false;
    }

    function getPendingValidationPatients() {
        return getAvailablePatients().filter(isPendingValidationPatient);
    }

    function getPrebiologicoStatus(patient) {
        // Adaptador: delega en FarmaciaPrebiologico.evaluatePatientPrebiologico
        // Sin lógica clínica duplicada. Solo adaptación de formato.
        if (
            typeof window !== 'undefined' &&
            window.FarmaciaPrebiologico &&
            typeof window.FarmaciaPrebiologico.evaluatePatientPrebiologico === 'function'
        ) {
            try {
                var result = window.FarmaciaPrebiologico.evaluatePatientPrebiologico(patient);
                return adaptPrebiologicoResult(result);
            } catch (e) {
                console.warn('[Farmacia] getPrebiologicoStatus: fallo en delegación', e);
            }
        }
        return buildPrebiologicoUnavailableResult();
    }

    function adaptPrebiologicoResult(result) {
        if (!result || !result.overallStatus) {
            return buildPrebiologicoUnavailableResult();
        }

        var checks = result.checks || [];

        // Mapa de estados nuevo → legacy
        var statusMap = {
            complete: 'ok',
            pending: 'pendiente',
            alert: 'alerta',
            not_applicable: 'no_aplica',
            unknown: 'no_informado',
            missing: 'no_informado'
        };

        // Mapa de categorías: tuberculosis → mantouxIgra
        var categoryKeyMap = {
            tuberculosis: 'mantouxIgra'
        };

        var items = {};
        var statusSet = {};
        for (var i = 0; i < checks.length; i++) {
            var check = checks[i];
            var cat = categoryKeyMap[check.category] || check.category;
            var itemStatus = statusMap[check.status] || 'no_informado';
            items[cat] = {
                status: itemStatus,
                label: check.label
            };
            statusSet[itemStatus] = true;
        }

        // Overall con prioridad: alerta > pendiente > no_informado > incompleto > ok
        var overall;
        if (result.overallStatus === 'complete') {
            overall = 'ok';
        } else if (statusSet['alerta']) {
            overall = 'alerta';
        } else if (statusSet['pendiente']) {
            overall = 'pendiente';
        } else if (statusSet['no_informado'] && !statusSet['ok'] && !statusSet['no_aplica']) {
            overall = 'no_informado';
        } else if (statusSet['no_informado']) {
            overall = 'incompleto';
        } else if (!statusSet['ok'] && !statusSet['no_aplica']) {
            overall = 'no_informado';
        } else {
            overall = 'ok';
        }

        // Label
        var labelMap = {
            ok: 'Prebiológico completo',
            alerta: 'Prebiológico con alertas',
            pendiente: 'Prebiológico pendiente',
            incompleto: 'Prebiológico incompleto',
            no_informado: 'Prebiológico no informado'
        };
        var label = result.summaryText || labelMap[overall] || 'Prebiológico no informado';

        // Missing: items cuyo status no es ok ni no_aplica
        var missing = [];
        for (var key in items) {
            if (items.hasOwnProperty(key) && items[key].status !== 'ok' && items[key].status !== 'no_aplica') {
                missing.push(items[key].label);
            }
        }

        // Blocking: canValidate === false
        var blocking = !result.canValidate;

        return {
            overall: overall,
            label: label,
            items: items,
            missing: missing,
            blocking: blocking
        };
    }

    function buildPrebiologicoUnavailableResult() {
        return {
            overall: 'no_informado',
            label: 'Prebiológico no informado',
            items: {},
            missing: ['Prebiológico no informado'],
            blocking: true
        };
    }

    function findAvailablePatientByCip(cip) {
        if (!cip) return null;
        var available = getAvailablePatients();
        var target = String(cip).trim().toUpperCase();
        for (var i = 0; i < available.length; i++) {
            if (String(available[i].cip || '').trim().toUpperCase() === target) return available[i];
        }
        return null;
    }

    /* N4: resolución de la solicitud Enfermería por su identidad EXACTA
       (solicitud_id). Solo registros importados de Enfermería (la puerta de
       importación v6 ya rechaza IDs duplicados). Prohibido cualquier fallback
       por CIP, fármaco, servicio o fecha: si el identificador no resuelve a
       un único registro de Enfermería, el contexto queda sin paciente
       (fail closed). */
    function findAvailablePatientBySolicitudId(solicitudId) {
        var target = String(solicitudId || '').trim();
        if (!target) return null;
        var available = getAvailablePatients();
        var matches = [];
        for (var i = 0; i < available.length; i++) {
            if (String(available[i].solicitud_id || '').trim() === target
                && isEnfermeriaImportCandidate(available[i])) {
                matches.push(available[i]);
            }
        }
        return matches.length === 1 ? matches[0] : null;
    }

    function getQueryContext() {
        var params = new URLSearchParams(window.location.search);
        var runtime = window.FarmaciaPatientFlowRuntime;
        var runtimePatient = runtime && typeof runtime.getCurrentPatient === 'function' ? runtime.getCurrentPatient() : null;
        var restarted = runtime && typeof runtime.getResolutionStatus === 'function' && runtime.getResolutionStatus() === 'restarted';
        /* #714 tramo 1: tras el runtime, el puntero de sessionStorage puede
           llevar el paciente cuando la dirección ya está limpia. */
        var pointerNow = window.FarmaciaPatientPointer ? window.FarmaciaPatientPointer.read() : null;
        var sid = restarted ? '' : String(params.get('solicitud_id') || '').trim();
        /* #1141: con solicitud_id en la dirección, el puntero guardado (último
           paciente abierto) no cuenta: la solicitud manda. */
        var cip = (restarted ? '' : (params.get('cip') || params.get('id') || (!sid && pointerNow && pointerNow.cip) || (runtimePatient && runtimePatient.cip) || '')).trim();
        var hasExplicitCip = !!cip;
        var patient = null;
        if (sid) {
            /* N4: una solicitud_id explícita resuelve SU PROPIO registro. Si
               no resuelve, o el CIP transportado no coincide con el registro
               de la solicitud, el contexto NO resuelve paciente ni hace
               fallback por CIP (nunca otra solicitud del mismo CIP). */
            patient = findAvailablePatientBySolicitudId(sid);
            if (patient && cip && String(patient.cip || '').trim().toUpperCase() !== String(cip).trim().toUpperCase()) {
                patient = null;
            }
            /* #1141: la solicitud encontrada aporta su CIP. */
            if (patient && !cip) cip = String(patient.cip || '').trim();
        } else if (cip) {
            patient = findAvailablePatientByCip(cip);
        }
        var patientFound = !!patient;
        return {
            cip: cip,
            solicitud_id: sid,
            servicio: restarted ? '' : (params.get('servicio') || (patientFound ? patient.servicio : '') || ''),
            servicioSlug: restarted ? '' : (params.get('servicio') || (patientFound ? patient.servicioSlug : '') || ''),
            patologia: restarted ? '' : (params.get('patologia') || (pointerNow && pointerNow.cip === cip ? pointerNow.patologia : '') || (patientFound ? patient.patologia : '') || ''),
            entrada: restarted ? '' : (params.get('entrada') || ''),
            patient: patient,
            hasExplicitCip: hasExplicitCip,
            patientNotFound: hasExplicitCip && !patientFound,
            status: patientFound ? 'loaded' : (hasExplicitCip ? 'not_found' : 'no_cip')
        };
    }

    function appendSolicitudIdParam(url, solicitudId) {
        if (!solicitudId) return url;
        var separator = String(url).indexOf('?') !== -1 ? '&' : '?';
        return url + separator + 'solicitud_id=' + encodeURIComponent(String(solicitudId));
    }

    function makeContextUrl(base, context = {}) {
        if (window.FarmaciaPatientFlowRuntime && typeof window.FarmaciaPatientFlowRuntime.makeContextUrl === 'function') {
            var runtimeUrl = window.FarmaciaPatientFlowRuntime.makeContextUrl(base, context);
            /* N4: el runtime reconstruye la URL técnica; la identidad de la
               solicitud debe sobrevivir también en esa ruta. */
            if (context && context.solicitud_id && String(runtimeUrl).indexOf('solicitud_id=') === -1) {
                return appendSolicitudIdParam(runtimeUrl, context.solicitud_id);
            }
            return runtimeUrl;
        }
        /* #714 tramo 1: sin runtime tampoco viaja el paciente en la URL. */
        const params = new URLSearchParams();
        if (context.servicio) params.set('servicio', context.servicio);
        if (context.entrada) params.set('entrada', context.entrada);
        if (context.solicitud_id) params.set('solicitud_id', context.solicitud_id);
        const query = params.toString();
        return query ? `${base}?${query}` : base;
    }

    function setText(id, value) {
        const el = typeof id === 'string' ? document.getElementById(id) : id;
        if (el) el.textContent = value || '—';
    }

    function setValue(id, value) {
        const el = document.getElementById(id);
        if (el && value !== undefined && value !== null && value !== '') el.value = value;
    }

    function clearChildren(el) {
        while (el && el.firstChild) el.removeChild(el.firstChild);
    }

    function createField(label, value) {
        const field = document.createElement('div');
        field.className = 'info-field';
        const labelEl = document.createElement('span');
        labelEl.className = 'info-field__label';
        labelEl.textContent = label;
        const valueEl = document.createElement('span');
        valueEl.className = 'info-field__value';
        valueEl.textContent = value || '—';
        field.append(labelEl, valueEl);
        return field;
    }

    function renderFields(container, fields) {
        clearChildren(container);
        fields.forEach(field => container.appendChild(createField(field.label, field.value)));
    }

    function appendIconText(parent, iconClass, text) {
        const icon = document.createElement('i');
        icon.className = `fas ${iconClass}`;
        icon.setAttribute('aria-hidden', 'true');
        parent.appendChild(icon);
        parent.appendChild(document.createTextNode(` ${text}`));
    }

    function populateSelect(select, options, placeholder) {
        clearChildren(select);
        const first = document.createElement('option');
        first.value = '';
        first.textContent = placeholder || 'Seleccionar...';
        select.appendChild(first);
        options.forEach(option => {
            const opt = document.createElement('option');
            opt.value = option;
            opt.textContent = option;
            select.appendChild(opt);
        });
    }

    const STATES = {
        PENDING: 'pending',
        VALIDATED: 'validated',
        FOLLOWUP: 'followup',
        DENIED: 'denied'
    };

    const DEMO_SESSION_NOTE = 'Demo — los datos se almacenan en memoria de sesión.';

    function statusClass(status) {
        if (status === STATES.VALIDATED) return 'nx-etiqueta nx-etiqueta--ok status-badge status-badge--validated';
        if (status === STATES.FOLLOWUP) return 'nx-etiqueta nx-etiqueta--info status-badge status-badge--followup';
        if (status === STATES.DENIED) return 'nx-etiqueta nx-etiqueta--error status-badge status-badge--denied';
        return 'nx-etiqueta nx-etiqueta--aviso status-badge status-badge--pending';
    }

    function downloadFile(name, content, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        a.click();
        URL.revokeObjectURL(a.href);
    }

    function copyTextToClipboard(text, successMessage) {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(text)
                .then(function () { alert(successMessage || 'Copiado al portapapeles.'); })
                .catch(function () { alert('No se pudo copiar al portapapeles. Copia manualmente.'); });
            return;
        }
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        try {
            var ok = document.execCommand('copy');
            document.body.removeChild(ta);
            if (ok) alert(successMessage || 'Copiado al portapapeles.');
            else alert('No se pudo copiar al portapapeles. Copia manualmente.');
        } catch (e) {
            document.body.removeChild(ta);
            alert('No se pudo copiar al portapapeles. Copia manualmente.');
        }
    }

    function insertNoCipBanner(bannerId) {
        if (document.getElementById(bannerId)) return;
        var banner = document.createElement('div');
        banner.id = bannerId;
        banner.className = 'no-cip-banner';
        var icon = document.createElement('i');
        icon.className = 'fas fa-info-circle';
        icon.setAttribute('aria-hidden', 'true');
        var msg = document.createElement('span');
        msg.textContent = ' Busca primero un paciente por CIP o accede desde el Quick View para precargar datos.';
        var link = document.createElement('a');
        link.href = 'farmacia_index.html';
        link.className = 'btn btn-secondary no-cip-banner__link';
        var linkIcon = document.createElement('i');
        linkIcon.className = 'fas fa-search';
        linkIcon.setAttribute('aria-hidden', 'true');
        link.appendChild(linkIcon);
        link.appendChild(document.createTextNode(' Ir al buscador de Farmacia'));
        banner.append(icon, msg, link);
        var firstCard = document.querySelector('section.nx-tarjeta, section.dashboard-card');
        if (firstCard) firstCard.parentNode.insertBefore(banner, firstCard);
    }

    /* #714 tramo 1: enlaces hacia pantallas de paciente. La URL lleva solo
       contexto técnico (servicio/entrada/solicitud_id); el paciente viaja en
       el puntero de sessionStorage (data-fh-cip en el enlace + clic). */
    function setPatientLink(link, base, context) {
        if (!link) return;
        var values = context || {};
        link.href = makeContextUrl(base, values);
        var cip = values.cip ? String(values.cip).trim() : '';
        if (cip) {
            link.setAttribute('data-fh-cip', cip);
            link.setAttribute('data-fh-patologia', values.patologia || '');
        } else {
            link.removeAttribute('data-fh-cip');
            link.removeAttribute('data-fh-patologia');
        }
    }

    /* Aviso de un solo uso: la búsqueda lateral pide a Inicio que abra la
       ficha rápida del paciente buscado (#714 tramo 1). */
    var PENDING_SEARCH_KEY = 'promueve.fh.pendingSearch.v1';
    function consumePendingSearch() {
        try {
            var pendingSearch = sessionStorage.getItem(PENDING_SEARCH_KEY) === '1';
            sessionStorage.removeItem(PENDING_SEARCH_KEY);
            return pendingSearch;
        } catch (problem) {
            return false;
        }
    }

    function goToPatient(base, context, extraParams) {
        var values = context || {};
        if (window.FarmaciaPatientPointer && values.cip) {
            window.FarmaciaPatientPointer.write({ cip: String(values.cip).trim(), patologia: values.patologia || '' });
        }
        var url = makeContextUrl(base, values);
        if (extraParams && typeof extraParams === 'object') {
            var extra = new URLSearchParams();
            Object.keys(extraParams).forEach(function (key) {
                if (extraParams[key] !== undefined && extraParams[key] !== null && extraParams[key] !== '') extra.set(key, extraParams[key]);
            });
            var query = extra.toString();
            if (query) url += (url.indexOf('?') === -1 ? '?' : '&') + query;
        }
        window.location.href = url;
    }

    /* Un único listener de clic delegado (captura): un enlace con
       data-fh-cip fija el puntero ANTES de navegar. Con modificadores (pestaña
       nueva) no escribe nada. */
    (function bindPatientPointerListener() {
        if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
        document.addEventListener('click', function (event) {
            try {
                if (!event || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                var target = event.target;
                if (!target || typeof target.closest !== 'function') return;
                var link = target.closest('a[data-fh-cip]');
                if (!link || !window.FarmaciaPatientPointer) return;
                window.FarmaciaPatientPointer.write({
                    cip: link.getAttribute('data-fh-cip') || '',
                    patologia: link.getAttribute('data-fh-patologia') || ''
                });
            } catch (problem) {
                /* noop */
            }
        }, true);
    })();

    /* #1115: sugerencias de la barra lateral. Solo `nombreReal`: `nombre`
       puede ser el relleno «Paciente importado <CIP>» y no debe buscarse ni
       mostrarse. Datos locales y síncronos; no se exporta. */

    /* #1141: pacientes del libro compartido (#1139). Su identidad es la
       declarada en el libro (`identifier_value`) y el nombre solo se muestra
       si el libro trae uno real (`patient_name`), así que aquí va vacío. La
       identidad la publica FarmaciaDataImports también en las páginas que no
       cargan el lector del libro. */
    function bridgeBookSuggestion(identifiers) {
        var list = Array.isArray(identifiers) ? identifiers : [];
        for (var i = 0; i < list.length; i++) {
            var value = list[i] && list[i].identifier_value;
            if (typeof value === 'string' && value.trim()) return { id: value.trim(), nombre: '' };
        }
        return null;
    }

    function listBridgeBookPatients() {
        var imports = window.FarmaciaDataImports;
        if (!imports || typeof imports.getSharedBookIdentities !== 'function') return [];
        var identities = [];
        try {
            identities = imports.getSharedBookIdentities();
        } catch (problem) {
            identities = [];
        }
        if (!Array.isArray(identities)) return [];
        return identities.map(function (identity) {
            return bridgeBookSuggestion(identity && identity.identifiers);
        }).filter(Boolean).sort(function (left, right) {
            return String(left.id).localeCompare(String(right.id));
        });
    }

    function listPatientsForSuggestions() {
        var suggestions = getAvailablePatients().filter(function (patient) {
            return patient && patient.cip;
        }).map(function (patient) {
            return { id: patient.cip, nombre: patient.nombreReal || '' };
        });
        var seen = Object.create(null);
        suggestions.forEach(function (patient) {
            seen[String(patient.id).trim().toUpperCase()] = true;
        });
        listBridgeBookPatients().forEach(function (patient) {
            var key = String(patient.id).trim().toUpperCase();
            if (seen[key]) return;
            seen[key] = true;
            suggestions.push(patient);
        });
        return suggestions;
    }

    function initSidebarSearch() {
        const input = qs('#patientSearch');
        if (!input) return;
        function openSidebarPatient(cip) {
            if (!cip) return;
            try { sessionStorage.setItem(PENDING_SEARCH_KEY, '1'); } catch (problem) { /* sin aviso: Inicio no abre la ficha */ }
            goToPatient('farmacia_index.html', { cip: cip });
        }
        const clearBtn = qs('#clearPatientSearch');
        if (clearBtn) {
            input.addEventListener('input', () => clearBtn.classList.toggle('hidden', !input.value));
            clearBtn.addEventListener('click', () => { input.value = ''; clearBtn.classList.add('hidden'); input.focus(); });
        }
        /* #1115: un solo buscador en toda la app (misma pieza que Reuma). La
           pieza va primero: si consume el Enter de una sugerencia activa, el
           Enter escrito a mano no navega dos veces. Sin pieza no pasa nada. */
        const buscador = window.NexusBuscadorPacientes;
        if (buscador && typeof buscador.conectarCampo === 'function') {
            const controlador = buscador.conectarCampo(input, {
                obtenerPacientes: listPatientsForSuggestions,
                id: patient => patient.id,
                nombre: patient => patient.nombre,
                alElegir: patient => openSidebarPatient(String(patient.id || '').trim())
            });
            document.addEventListener('farmacia:data-imported', () => controlador.refrescar());
            /* Al cambiar el texto se cierra la lista: una sugerencia de la
               consulta anterior no debe poder elegirse. */
            input.addEventListener('input', () => controlador.cerrar());
        }
        input.addEventListener('keydown', event => {
            if (event.key !== 'Enter' || event.defaultPrevented) return;
            openSidebarPatient(input.value.trim());
        });
    }

    function initContextSummary() {
        const context = getQueryContext();
        qsa('[data-context="cip"]').forEach(el => { el.textContent = context.cip || 'CIP no indicado'; });
        qsa('[data-context="servicio"]').forEach(el => { el.textContent = context.servicio || 'Servicio no indicado'; });
        qsa('[data-context="patologia"]').forEach(el => { el.textContent = context.patologia || 'Patología no indicada'; });
    }

    /* #1032: con el modo demo apagado el indicador no anuncia el dataset de ejemplo. */
    function neutralizeDemoStatusIfOff() {
        if (!window.FARMACIA_MODO || window.FARMACIA_MODO.pacientesDemo !== false) return;
        const indicator = document.getElementById('dbStatusIndicator');
        if (!indicator) return;
        const labelEl = document.getElementById('dbStatusLabel');
        if (labelEl) labelEl.textContent = 'Sin datos cargados';
        const timeEl = indicator.querySelector('.db-status-indicator__time');
        if (timeEl) timeEl.textContent = 'Carga un Excel desde Inicio';
        indicator.setAttribute('title', 'Datos de Farmacia');
    }

    /* #1032: con el modo demo apagado se quitan los avisos de «datos sintéticos» (marcados con data-solo-demo). */
    function removeDemoNoticesIfOff() {
        if (!window.FARMACIA_MODO || window.FARMACIA_MODO.pacientesDemo !== false) return;
        qsa('[data-solo-demo]').forEach((el) => { if (el.parentNode) el.parentNode.removeChild(el); });
    }

    /* #1032: con el modo demo apagado Inicio no ofrece atajos a pacientes de ejemplo. */
    function removeDemoCipHintsIfOff() {
        if (!window.FARMACIA_MODO || window.FARMACIA_MODO.pacientesDemo !== false) return;
        qsa('#fhLegacySearchPanel .nx-campo__ayuda').forEach((el) => {
            if (el.textContent && el.textContent.indexOf('CIP-DEMO-FH') !== -1 && el.parentNode) {
                el.parentNode.removeChild(el);
            }
        });
        const demoCard = document.getElementById('demoCaseFh004');
        if (demoCard && demoCard.parentNode) demoCard.parentNode.removeChild(demoCard);
    }

    document.addEventListener('DOMContentLoaded', () => {
        initSidebarSearch();
        initContextSummary();
        neutralizeDemoStatusIfOff();
        removeDemoCipHintsIfOff();
        removeDemoNoticesIfOff();
    });

    window.FarmaciaCatalog = (function () {
        var drugs = [];
        var loaded = false;
        var loading = false;
        var totalCount = 0;
        var cimaCount = 0;
        var localCount = 0;
        var snapshotRegistry = null;
        var FARMACIA_DRUG_SNAPSHOT_KEY = 'farmacia_drug_snapshot';
        var FARMACIA_DRUG_SNAPSHOT_REGISTRY_KEY = 'farmacia_drug_snapshot_registry_v2';
        var SNAPSHOT_REGISTRY_VERSION = 2;
        // Carga perezosa (#956, decisión de Sil 25-11): al entrar solo se lee
        // el JSON pequeño de los fármacos propios del hospital; el catálogo
        // completo es SOLO el respaldo cuando la AEMPS no responde, y se lee
        // una vez por pantalla.
        var CATALOG_LOCALES_PATH = 'data/catalogos/farmacia/catalogo_locales.json';
        // #1058 (Sil, 05-12-2026): el catálogo completo lo lee el núcleo
        // compartido (modules/catalogoFarmacos.js, window.NexusCatalogoFarmacos):
        // JSON ligero y, solo si falla, el Excel. Aquí no se nombra la ruta.
        var nivel = 'nada'; // 'nada' | 'locales' | 'completo'
        var localesDisponibles = false;
        var respaldoPromise = null;
        var respaldoFallido = false;
        var catalogStatus = { state: 'idle', message: 'Catálogo farmacológico: pendiente de carga automática' };

        function updateCatalogStatusUi() {
            var statusNodes = document.querySelectorAll('[data-catalog-status]');
            statusNodes.forEach(function (node) {
                node.textContent = catalogStatus.message;
                // Pantallas migradas (#956 tramo 7): el estado va como texto en su pieza, sin el aspecto de la barra.
                if (node.hasAttribute('data-catalog-solo-texto')) return;
                node.className = 'catalog-sidebar-status';
                if (catalogStatus.state === 'loaded') {
                    node.classList.add('catalog-status--loaded');
                } else if (catalogStatus.state === 'missing') {
                    node.classList.add('catalog-status--manual');
                } else if (catalogStatus.state === 'error') {
                    node.classList.add('catalog-status--error');
                }
            });
            var noteEl = document.getElementById('catalogSidebarNote');
            if (noteEl) {
                if (nivel === 'completo') {
                    noteEl.textContent = 'Catálogo guardado: ' + totalCount + ' fármacos';
                } else if (estadoCima() === 'respaldo') {
                    noteEl.textContent = 'Catálogo guardado: se lee al buscar';
                } else if (localesDisponibles) {
                    noteEl.textContent = '+ ' + localCount + ' fármacos propios del hospital';
                } else {
                    noteEl.textContent = 'Fármacos propios del hospital: no disponibles';
                }
            }
        }

        function setCatalogStatus(state, message) {
            catalogStatus = { state: state, message: message };
            updateCatalogStatusUi();
        }

        // Estado de CIMA recordado en la sesión ('directo' | 'respaldo');
        // 'directo' mientras no se sepa otra cosa. La clave la escribe
        // modules/cimaSearch.js al buscar; algunas pantallas (p. ej. el
        // índice de Farmacia) no cargan ese módulo, así que aquí se lee
        // también la clave directamente para recordar el estado sin pedir
        // nada a la AEMPS.
        var CIMA_ESTADO_KEY = 'nexusCimaEstado';

        function estadoCima() {
            if (window.HubTools && HubTools.cimaSearch && HubTools.cimaSearch.estado) {
                return HubTools.cimaSearch.estado();
            }
            try {
                if (sessionStorage.getItem(CIMA_ESTADO_KEY) === 'respaldo') return 'respaldo';
            } catch (error) {
                // Sin almacenamiento: por defecto, CIMA en directo.
            }
            return 'directo';
        }

        // El aviso dice la verdad: si la AEMPS responde, «CIMA en directo»;
        // si no responde, que hay respaldo (o que el respaldo falló).
        function pintarEstado() {
            var estado = estadoCima();
            if (estado === 'respaldo' && respaldoFallido) {
                setCatalogStatus('error', 'CIMA no responde y el respaldo no se pudo leer');
            } else if (estado === 'respaldo') {
                setCatalogStatus('missing', 'CIMA no responde: respaldo en uso');
            } else {
                setCatalogStatus('loaded', 'CIMA en directo');
            }
        }

        function isTruthyRobust(value) {
            if (value === true || value === 1 || value === '1') return true;
            if (value === false || value === 0 || value === '0') return false;
            if (value === null || value === undefined || value === '') return false;
            var s = String(value).trim().toUpperCase();
            return s === 'TRUE' || s === 'SI' || s === 'SÍ' || s === 'YES' || s === '1';
        }

        function buildSearchableText(drug) {
            return [
                drug.nombre_comercial || '',
                drug.principio_activo || '',
                drug.nombre_presentacion || '',
                drug.display_name || '',
                drug.codigo_nacional || '',
                drug.nregistro || '',
                drug.drug_id || ''
            ].join(' ').toLowerCase();
        }

        function buildStableCatalogId(sourceType, nativeId, metadataParts) {
            var preferred = nativeId == null ? '' : String(nativeId).trim();
            if (preferred) return preferred;
            var canonical = (metadataParts || []).map(function (value) {
                return value == null ? '' : String(value).trim().toLowerCase();
            }).join('\u001f');
            if (!canonical.replace(/\u001f/g, '')) return '';
            var hash = 2166136261;
            for (var i = 0; i < canonical.length; i++) {
                hash ^= canonical.charCodeAt(i);
                hash = Math.imul(hash, 16777619);
            }
            return String(sourceType || 'CATALOG').toUpperCase() + '-AUTO-' + (hash >>> 0).toString(16).padStart(8, '0') + '-' + canonical.length;
        }

        function normalizeCIMA(row) {
            function textTrim(value) {
                return value == null ? '' : String(value).trim();
            }
            var cn = row.codigo_nacional != null ? String(row.codigo_nacional) : '';
            var nr = row.nregistro != null ? String(row.nregistro) : '';
            var nc = textTrim(row.nombre_comercial);
            var pa = textTrim(row.principio_activo);
            var np = textTrim(row.nombre_presentacion);
            var dose = textTrim(row.dosis_presentacion);
            var via = textTrim(row.via);
            var forma = textTrim(row.forma_farmaceutica);
            return {
                nombre_comercial: nc,
                principio_activo: pa,
                nombre_presentacion: np,
                codigo_nacional: cn,
                nregistro: nr,
                dosis: dose,
                via: via,
                es_hospitalario: row.es_hospitalario_derivado || '',
                biosimilar: row.biosimilar || '',
                drug_id: buildStableCatalogId('CIMA', row.drug_source_id, [cn, nr, nc, pa, np, dose, via, forma]),
                source_type: 'CIMA',
                display_name: nc || np || '',
                forma_farmaceutica: forma,
                _searchable: ''
            };
        }

        function normalizeLOCAL(row) {
            var dn = row.display_name || '';
            var ncs = row.nombre_comercial_si_existe || '';
            var pam = row.principio_activo_o_molecula || '';
            var pt = row.presentacion_texto || '';
            var dose = row.dosis_texto || '';
            var via = row.via || '';
            var forma = row.forma_farmaceutica || '';
            return {
                nombre_comercial: ncs || dn || '',
                principio_activo: pam,
                nombre_presentacion: pt,
                codigo_nacional: '',
                nregistro: '',
                dosis: dose,
                via: via,
                es_hospitalario: 'SI',
                biosimilar: '',
                drug_id: buildStableCatalogId('LOCAL', row.local_drug_id, [dn, ncs, pam, pt, dose, via, forma, row.tipo_situacion]),
                source_type: 'LOCAL',
                display_name: dn || '',
                forma_farmaceutica: forma,
                tipo_situacion: row.tipo_situacion || '',
                activo_en_catalogo: row.activo_en_catalogo || '',
                _searchable: ''
            };
        }

        // Filas crudas (CIMA + locales) a catálogo en memoria: normaliza,
        // calcula el texto de búsqueda y actualiza los contadores. Compartido
        // por el Excel y el JSON ligero (#1031 tramo 1b).
        function cargarFilas(cimaData, localData) {
            var cimaNormalized = cimaData.map(normalizeCIMA);
            var localNormalized = localData.map(normalizeLOCAL);
            drugs = cimaNormalized.concat(localNormalized);
            for (var i = 0; i < drugs.length; i++) {
                drugs[i]._searchable = buildSearchableText(drugs[i]);
            }
            cimaCount = cimaNormalized.length;
            localCount = localNormalized.length;
            totalCount = drugs.length;
            loaded = true;
            return { totalCount: totalCount, cimaCount: cimaCount, localCount: localCount, loaded: loaded };
        }

        // Workbook recibido de fuera (carga manual): las filas las extrae el
        // núcleo compartido, que lanza el mensaje de siempre si falta SheetJS.
        function loadFromExcel(arrayBuffer) {
            var nucleo = (typeof window !== 'undefined') ? window.NexusCatalogoFarmacos : null;
            if (nucleo && typeof nucleo.filasDesdeExcel === 'function') {
                var filas = nucleo.filasDesdeExcel(arrayBuffer);
                return cargarFilas(filas.cima, filas.local);
            }
            // Sin el núcleo (comprobaciones que evalúan este fichero solo) se
            // mantiene la lectura local de las dos hojas con SheetJS.
            if (typeof XLSX === 'undefined') {
                throw new Error('SheetJS (XLSX) no está disponible. Cargue vendor/sheetjs/xlsx.full.min.js antes.');
            }
            var workbook = XLSX.read(new Uint8Array(arrayBuffer), { type: 'array' });
            var cimaSheet = workbook.Sheets['CATALOGO_CIMA'];
            var localSheet = workbook.Sheets['CATALOGO_LOCAL_ESPECIAL'];
            if (!cimaSheet || !localSheet) {
                throw new Error('El Excel no contiene las hojas esperadas: CATALOGO_CIMA y CATALOGO_LOCAL_ESPECIAL.');
            }
            return cargarFilas(
                XLSX.utils.sheet_to_json(cimaSheet, { defval: '' }),
                XLSX.utils.sheet_to_json(localSheet, { defval: '' })
            );
        }

        function search(query) {
            if (!loaded || !query || String(query).trim().length < 2) return [];
            var q = String(query).trim().toLowerCase();
            var results = [];
            for (var i = 0; i < drugs.length; i++) {
                if (drugs[i]._searchable && drugs[i]._searchable.indexOf(q) !== -1) {
                    results.push(drugs[i]);
                    if (results.length >= 15) break;
                }
            }
            return results;
        }

        function normalizeSnapshotContext(context) {
            if (!context || typeof context !== 'object') return null;
            var normalized = {
                slot: String(context.slot || '').trim().toLowerCase(),
                cip: String(context.cip || '').trim().toUpperCase(),
                tratamiento_id: String(context.tratamiento_id || '').trim(),
                linea_id: String(context.linea_id || '').trim()
            };
            var approvedFixedSlot = normalized.slot === 'validacion.solicitado'
                || normalized.slot === 'validacion.validado'
                || normalized.slot === 'primera_visita.tratamiento'
                || normalized.slot === 'seguimiento.tratamiento';
            var approvedRelatedSlot = /^seguimiento\.relacionado:[a-z0-9][a-z0-9._-]*$/.test(normalized.slot);
            if ((!approvedFixedSlot && !approvedRelatedSlot) || !normalized.cip) return null;
            return normalized;
        }

        function snapshotContextKey(context) {
            var normalized = normalizeSnapshotContext(context);
            if (!normalized) return '';
            return [normalized.slot, normalized.cip, normalized.tratamiento_id, normalized.linea_id]
                .map(function (part) { return encodeURIComponent(part); }).join('|');
        }

        function emptySnapshotRegistry() {
            return { version: SNAPSHOT_REGISTRY_VERSION, snapshots: {} };
        }

        function persistSnapshotRegistry() {
            try {
                sessionStorage.setItem(FARMACIA_DRUG_SNAPSHOT_REGISTRY_KEY, JSON.stringify(snapshotRegistry || emptySnapshotRegistry()));
            } catch (e) { /* sessionStorage unavailable */ }
        }

        function loadSnapshotRegistry() {
            if (snapshotRegistry) return snapshotRegistry;
            snapshotRegistry = emptySnapshotRegistry();
            try {
                // The historical singleton has no slot/CIP context and is never reusable safely.
                sessionStorage.removeItem(FARMACIA_DRUG_SNAPSHOT_KEY);
                var raw = sessionStorage.getItem(FARMACIA_DRUG_SNAPSHOT_REGISTRY_KEY);
                if (!raw) return snapshotRegistry;
                var parsed = JSON.parse(raw);
                if (parsed && parsed.version === SNAPSHOT_REGISTRY_VERSION && parsed.snapshots && typeof parsed.snapshots === 'object' && !Array.isArray(parsed.snapshots)) {
                    snapshotRegistry = parsed;
                    var sanitized = false;
                    Object.keys(snapshotRegistry.snapshots).forEach(function (key) {
                        var snapshot = snapshotRegistry.snapshots[key];
                        var context = snapshot && snapshot.context;
                        if (!isValidStoredSnapshot(snapshot, context) || snapshotContextKey(context) !== key) {
                            delete snapshotRegistry.snapshots[key];
                            sanitized = true;
                        }
                    });
                    if (sanitized) persistSnapshotRegistry();
                } else {
                    sessionStorage.removeItem(FARMACIA_DRUG_SNAPSHOT_REGISTRY_KEY);
                }
            } catch (e) {
                snapshotRegistry = emptySnapshotRegistry();
                try { sessionStorage.removeItem(FARMACIA_DRUG_SNAPSHOT_REGISTRY_KEY); } catch (ignore) { /* unavailable */ }
            }
            return snapshotRegistry;
        }

        function isValidStoredSnapshot(snapshot, context) {
            if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) return false;
            var storedContext = normalizeSnapshotContext(snapshot.context);
            if (!storedContext || snapshotContextKey(storedContext) !== snapshotContextKey(context)) return false;
            if (!snapshot.selected_drug_id || !snapshot.source_type) return false;
            return snapshot.source_type === 'CIMA' || snapshot.source_type === 'LOCAL';
        }

        function isConcreteCatalogSelection(drug) {
            return !!(drug && drug.drug_id && (drug.source_type === 'CIMA' || drug.source_type === 'LOCAL') && (drug.nombre_presentacion || drug.dosis));
        }

        function catalogStringValue(value) {
            return value == null ? '' : String(value).trim();
        }

        function normalizeCatalogVia(value) {
            var raw = catalogStringValue(value);
            var key = raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
            if (!key) return '';
            if (key.indexOf('via_de_administracion_') === 0) key = key.slice('via_de_administracion_'.length);
            else if (key.indexOf('via_') === 0) key = key.slice('via_'.length);
            else if (key.indexOf('administracion_') === 0) key = key.slice('administracion_'.length);
            if (key === 'sc' || key === 'subcutanea' || key === 'subcutanea_subcutanea') return 'SC';
            if (key === 'iv' || key === 'intravenosa') return 'IV';
            if (key === 'oral' || key === 'vo' || key === 'v_o') return 'Oral';
            if (key === 'im' || key === 'intramuscular') return 'IM';
            return raw;
        }

        function mapCatalogViaToSelect(value) {
            var via = normalizeCatalogVia(value);
            if (via === 'SC' || via === 'IV' || via === 'Oral' || via === 'IM') return via;
            return via ? 'Otra' : '';
        }

        function firstCatalogValue() {
            for (var i = 0; i < arguments.length; i++) {
                var value = catalogStringValue(arguments[i]);
                if (value) return value;
            }
            return '';
        }

        function shouldApplyCatalogProposal(currentValue, previousValue) {
            var current = catalogStringValue(currentValue);
            return !current || current === '—' || current === 'Pendiente de completar por Farmacia' || current === catalogStringValue(previousValue);
        }

        function buildCatalogProposalForSlot(slot, drug) {
            var selected = drug && typeof drug === 'object' ? drug : {};
            var normalizedSlot = String(slot || '').trim().toLowerCase();
            var presentation = catalogStringValue(selected.nombre_presentacion);
            var dose = catalogStringValue(selected.dosis);
            var route = mapCatalogViaToSelect(selected.via);
            if (normalizedSlot === 'validacion.solicitado') {
                return { dosis_texto: dose, via: route };
            }
            if (normalizedSlot === 'primera_visita.tratamiento') {
                return { dosis_texto: firstCatalogValue(presentation, dose), via: route };
            }
            return {
                presentacion: presentation,
                dosis_texto: dose,
                via: route
            };
        }

        function reconcileCatalogSelection(current, previousSnapshot, drug, slot) {
            var existing = current && typeof current === 'object' ? current : {};
            var selected = drug && typeof drug === 'object' ? drug : {};
            var previous = previousSnapshot && previousSnapshot.proposal_values && typeof previousSnapshot.proposal_values === 'object'
                ? previousSnapshot.proposal_values : {};
            var contextualSlot = slot || (previousSnapshot && previousSnapshot.context && previousSnapshot.context.slot) || '';
            var values = Object.assign({}, existing);
            values.farmaco_nombre = firstCatalogValue(selected.display_name, selected.nombre_comercial, selected.principio_activo);
            values.nombre_comercial = catalogStringValue(selected.nombre_comercial);
            values.principio_activo = catalogStringValue(selected.principio_activo);
            values.codigo_nacional = catalogStringValue(selected.codigo_nacional);
            values.nregistro = catalogStringValue(selected.nregistro);
            values.selected_drug_id = firstCatalogValue(selected.drug_id, selected.selected_drug_id);
            values.source_type = selected.source_type === 'CIMA' || selected.source_type === 'LOCAL' ? selected.source_type : '';
            values.fuente = values.source_type === 'CIMA' ? 'cima' : (values.source_type === 'LOCAL' ? 'local_especial' : '');
            var proposed = buildCatalogProposalForSlot(contextualSlot, selected);
            var nextProposalValues = {};
            Object.keys(proposed).forEach(function (field) {
                if (shouldApplyCatalogProposal(existing[field], previous[field])) {
                    values[field] = proposed[field];
                    if (proposed[field]) nextProposalValues[field] = proposed[field];
                }
            });
            return { values: values, proposal_values: nextProposalValues };
        }

        function selectDrug(drug, context, metadata) {
            var normalizedContext = normalizeSnapshotContext(context);
            var key = snapshotContextKey(normalizedContext);
            if (!key || !isConcreteCatalogSelection(drug)) return null;
            var selectedSnapshot = {
                version: SNAPSHOT_REGISTRY_VERSION,
                context: normalizedContext,
                drug_id: drug.drug_id || '',
                selected_drug_id: drug.drug_id || '',
                source_type: drug.source_type || '',
                nombre_snapshot: drug.nombre_comercial || drug.display_name || '',
                principio_activo_snapshot: drug.principio_activo || '',
                presentacion_snapshot: drug.nombre_presentacion || '',
                via_snapshot: drug.via || '',
                codigo_nacional_snapshot: drug.codigo_nacional || '',
                nregistro_snapshot: drug.nregistro || '',
                nombre_comercial: drug.nombre_comercial || '',
                dosis_presentacion: drug.dosis || '',
                etiquetas: {
                    es_hospitalario: isTruthyRobust(drug.es_hospitalario),
                    biosimilar: isTruthyRobust(drug.biosimilar)
                },
                proposal_values: metadata && metadata.proposal_values && typeof metadata.proposal_values === 'object'
                    ? Object.assign({}, metadata.proposal_values) : {},
                selected_at: new Date().toISOString()
            };
            var registry = loadSnapshotRegistry();
            registry.snapshots[key] = selectedSnapshot;
            persistSnapshotRegistry();
            return selectedSnapshot;
        }

        function getSnapshot(context) {
            var key = snapshotContextKey(context);
            if (!key) {
                try { sessionStorage.removeItem(FARMACIA_DRUG_SNAPSHOT_KEY); } catch (e) { /* unavailable */ }
                return null;
            }
            var registry = loadSnapshotRegistry();
            var snapshot = registry.snapshots[key];
            if (!isValidStoredSnapshot(snapshot, context)) {
                if (snapshot !== undefined) {
                    delete registry.snapshots[key];
                    persistSnapshotRegistry();
                }
                return null;
            }
            return snapshot;
        }

        function clearSnapshot(context) {
            var key = snapshotContextKey(context);
            if (!key) return false;
            var registry = loadSnapshotRegistry();
            if (registry.snapshots[key] === undefined) return false;
            delete registry.snapshots[key];
            persistSnapshotRegistry();
            return true;
        }

        function getStatusText() {
            if (!loaded) return 'Catálogo no cargado';
            return totalCount + ' fármacos (CIMA: ' + cimaCount + ' + Locales: ' + localCount + ')';
        }

        function ensureXLSX(callback, onError) {
            if (typeof XLSX !== 'undefined') { callback(); return; }
            if (typeof window !== 'undefined' && window.NexusExcel && typeof window.NexusExcel.cargar === 'function') {
                window.NexusExcel.cargar().then(function () { callback(); }, function (err) {
                    if (typeof onError === 'function') onError(err && err.message ? err.message : 'No se pudo cargar la librería de Excel.');
                });
                return;
            }
            var script = document.createElement('script');
            script.src = 'vendor/sheetjs/xlsx.full.min.js?v=0.20.3';
            script.onload = callback;
            script.onerror = function () {
                if (typeof onError === 'function') onError('No se pudo cargar la librería SheetJS desde vendor/sheetjs/xlsx.full.min.js.');
            };
            document.head.appendChild(script);
        }

        function autoLoad() {
            if (loaded || loading) return;
            loading = true;
            function terminarLocales(conLocales) {
                if (conLocales) {
                    localesDisponibles = true;
                } else {
                    drugs = [];
                    localesDisponibles = false;
                }
                nivel = 'locales';
                loaded = true;
                loading = false;
                localCount = drugs.length;
                cimaCount = 0;
                totalCount = drugs.length;
                pintarEstado();
                document.dispatchEvent(new CustomEvent('farmacia:catalog-loaded', { detail: { totalCount: totalCount, cimaCount: cimaCount, localCount: localCount, loaded: true } }));
            }
            try {
                fetch(CATALOG_LOCALES_PATH)
                    .then(function (response) {
                        if (response.ok) return response.json();
                        throw new Error('fetch_failed');
                    })
                    .then(function (json) {
                        var filas = (json && Array.isArray(json.filas)) ? json.filas.map(normalizeLOCAL) : [];
                        drugs = filas;
                        for (var i = 0; i < drugs.length; i++) {
                            drugs[i]._searchable = buildSearchableText(drugs[i]);
                        }
                        terminarLocales(true);
                    })
                    .catch(function () {
                        // Con CIMA en directo el buscador funciona aunque fallen
                        // los propios del hospital: se entra igual.
                        terminarLocales(false);
                    });
            } catch (error) {
                terminarLocales(false);
            }
        }

        // Catálogo completo: se empieza a leer al entrar en el campo de fármaco
        // (#1031) y es el respaldo si la AEMPS no responde. Una única promesa
        // por pantalla; nunca rechaza y resuelve true si quedó cargado. Las
        // filas las entrega el núcleo compartido (#1058): JSON ligero y, solo
        // si falla, el Excel de siempre.
        function cargarRespaldo() {
            if (nivel === 'completo') return Promise.resolve(true);
            if (respaldoFallido) return Promise.resolve(false);
            if (respaldoPromise) return respaldoPromise;
            respaldoPromise = new Promise(function (resolve) {
                var fallo = function () {
                    respaldoFallido = true;
                    pintarEstado();
                    resolve(false);
                };
                var nucleo = (typeof window !== 'undefined') ? window.NexusCatalogoFarmacos : null;
                if (!nucleo || typeof nucleo.cargarFilas !== 'function') {
                    fallo();
                    return;
                }
                try {
                    nucleo.cargarFilas().then(function (filas) {
                        cargarFilas(filas.cima, filas.local);
                        nivel = 'completo';
                        pintarEstado();
                        resolve(true);
                    }).catch(fallo);
                } catch (error) {
                    fallo();
                }
            });
            return respaldoPromise;
        }

        // Envoltorio de loadFromExcel (carga manual/respaldo): tras cargar el
        // Excel completo el nivel sube a 'completo' y el aviso se repinta.
        function loadFromExcelConNivel(arrayBuffer) {
            var result = loadFromExcel(arrayBuffer);
            nivel = 'completo';
            pintarEstado();
            return result;
        }

        function initSidebarCatalog() {
            // Primero el estado recordado de la sesión: la pantalla muestra
            // al entrar el aviso verdadero sin pedir nada.
            pintarEstado();
            autoLoad();
            var btnLoad = document.getElementById('sidebarLoadCatalog');
            if (btnLoad) btnLoad.classList.add('hidden');
            var fileInput = document.getElementById('sidebarFileCatalog');
            if (fileInput) fileInput.classList.add('hidden');
            updateCatalogStatusUi();
        }

        document.addEventListener('nexus:cima-estado', pintarEstado);

        document.addEventListener('DOMContentLoaded', function () {
            initSidebarCatalog();
        });

        return {
            get drugs() { return drugs; },
            get loaded() { return loaded; },
            get totalCount() { return totalCount; },
            get cimaCount() { return cimaCount; },
            get localCount() { return localCount; },
            get selectedSnapshot() { return null; },
            get nivel() { return nivel; },
            loadFromExcel: loadFromExcelConNivel,
            cargarRespaldo: cargarRespaldo,
            search: search,
            selectDrug: selectDrug,
            getSnapshot: getSnapshot,
            clearSnapshot: clearSnapshot,
            normalizeSnapshotContext: normalizeSnapshotContext,
            snapshotContextKey: snapshotContextKey,
            isConcreteCatalogSelection: isConcreteCatalogSelection,
            buildCatalogProposalForSlot: buildCatalogProposalForSlot,
            reconcileCatalogSelection: reconcileCatalogSelection,
            mapCatalogViaToSelect: mapCatalogViaToSelect,
            getStatusText: getStatusText,
            autoLoad: autoLoad,
            getStatus: function () { return Object.assign({}, catalogStatus); },
            ensureXLSX: ensureXLSX
        };
    })();

    window.FarmaciaDataImports = (function () {
        var importStates = {
            enfermeria: readImportedDataset('enfermeria'),
            farmacia: readImportedDataset('farmacia')
        };

        function emitImportEvent(kind, detail) {
            document.dispatchEvent(new CustomEvent('farmacia:data-imported', {
                detail: Object.assign({ kind: kind }, detail || {})
            }));
        }

        function getKindLabel(kind) {
            return kind === 'enfermeria' ? 'Enfermería' : 'Farmacia';
        }

        /* #1139 (decisión de Sil, 11-12-2026): mientras se usa, el libro
           Bridge acompaña por las páginas de Farmacia de la pestaña. Se guarda
           una copia de texto plano en sessionStorage, aparte de la clave
           antigua; nunca en localStorage. */
        var LIBRO_COMPARTIDO_KEY = 'HubClinico_LibroFarmacia';

        /* #1141: identidad declarada por el libro (paciente e identificadores),
           sin datos clínicos. Viaja con la copia compartida para que el
           buscador lateral la use también en las páginas que no cargan el
           lector del libro. */
        function declaredBookIdentities(bridgeReadModel) {
            if (!bridgeReadModel || !bridgeReadModel.patients) return [];
            return Object.keys(bridgeReadModel.patients).sort().map(function (patientId) {
                var patient = bridgeReadModel.patients[patientId];
                var identifiers = Array.isArray(patient && patient.identifiers) ? patient.identifiers : [];
                return {
                    patient_id: patientId,
                    identifiers: identifiers.map(function (identifier) {
                        return {
                            identifier_system: identifier ? identifier.identifier_system : null,
                            identifier_value: identifier ? identifier.identifier_value : null
                        };
                    })
                };
            });
        }

        var snapshotByModel = new WeakMap();

        function guardarLibroCompartido(workbook, fileName, importedAt, bridgeReadModel, snapshot) {
            var payload;
            try {
                payload = JSON.stringify({
                    snapshot: snapshot || (bridgeReadModel && snapshotByModel.get(bridgeReadModel)) || window.FarmaciaBridgeV2Reader.snapshotWorkbook(workbook),
                    file_name: fileName || '',
                    imported_at: importedAt,
                    identities: declaredBookIdentities(bridgeReadModel)
                });
            } catch (error) {
                removeLibroCompartido();
                return false;
            }
            try {
                window.sessionStorage.setItem(LIBRO_COMPARTIDO_KEY, payload);
                return true;
            } catch (error) {
                try { window.sessionStorage.removeItem(LIBRO_COMPARTIDO_KEY); } catch (ignored) {}
                return false;
            }
        }

        function removeLibroCompartido() {
            try { window.sessionStorage.removeItem(LIBRO_COMPARTIDO_KEY); } catch (error) {}
        }

        /* Recupera la copia del libro al abrir cada página. Idempotente: si ya
           hay libro de Farmacia activo, no hace nada. Sin lector cargado no
           marca nada (se reintenta en la siguiente llamada). */
        function restaurarLibroCompartido() {
            var current = importStates.farmacia;
            if (current) return current;
            var lector = window.FarmaciaBridgeV2Reader;
            if (!lector || typeof lector.readSnapshot !== 'function') return null;
            var raw = null;
            try { raw = window.sessionStorage.getItem(LIBRO_COMPARTIDO_KEY); } catch (error) { raw = null; }
            if (!raw) return null;
            var copia = null;
            try { copia = JSON.parse(raw); } catch (error) { copia = null; }
            var modelo = null;
            if (copia && copia.snapshot) {
                try {
                    modelo = lector.readSnapshot(copia.snapshot, {
                        fileName: copia.file_name || '',
                        importedAt: copia.imported_at
                    });
                } catch (error) {
                    console.warn('[Farmacia] copia del libro compartido descartada', error);
                    modelo = null;
                }
            }
            if (!modelo || modelo.metadata.header_column_count !== 168) {
                removeLibroCompartido();
                return null;
            }
            if (copia && copia.snapshot) snapshotByModel.set(modelo, copia.snapshot);
            var dataPort = null;
            if (window.FarmaciaRawExcelDataSource && typeof window.FarmaciaRawExcelDataSource.create === 'function'
                && window.FarmaciaPatientFlowRuntime && typeof window.FarmaciaPatientFlowRuntime.setDataPort === 'function') {
                dataPort = window.FarmaciaRawExcelDataSource.create(modelo);
                window.FarmaciaPatientFlowRuntime.setDataPort(dataPort);
            }
            var state = {
                kind: 'farmacia',
                format: 'farmacia_bridge_v2_raw',
                sourceLabel: 'Farmacia',
                fileName: copia.file_name || '',
                importedAt: modelo.metadata.imported_at,
                rowCount: modelo.metadata.row_count,
                eventCount: modelo.metadata.event_count,
                patientCount: modelo.metadata.patient_count,
                bridgeReadModel: modelo,
                dataPort: dataPort,
                storage: 'runtime_memory',
                shared: true
            };
            importStates.farmacia = state;
            updateAllImportUi();
            emitImportEvent('farmacia', { format: state.format, state: state, restored: true });
            return state;
        }

        function aceptarCambioLibro() {
            var runtime = window.FarmaciaPatientFlowRuntime;
            var current = runtime && runtime.getCurrentEnvelope && runtime.getCurrentEnvelope();
            return !current || !current.dirty || window.confirm(
                'Hay cambios de este paciente sin guardar. ¿Descartarlos y cerrar su ficha? Si cancelas se conserva el libro actual.'
            );
        }

        // Se compara el contenido completo de las filas de cada acto en la copia
        // del libro (incluidas referencias, PROM y hoja), ignorando la posición
        // física y el nombre del archivo.
        function normalizeSnapshotCells(row) {
            var cells = Array.isArray(row) ? row.map(function (cell) {
                return cell === undefined || cell === null ? '' : String(cell);
            }) : [];
            while (cells.length && cells[cells.length - 1] === '') cells.pop();
            return cells;
        }
        function normalizeTsvLine(line) {
            return normalizeSnapshotCells(String(line).split('\t'));
        }
        function snapshotColumnIndex(snapshot, column) {
            if (!snapshot || !snapshot.sheets || typeof snapshot.sheets !== 'object') return -1;
            var names = Object.keys(snapshot.sheets);
            for (var i = 0; i < names.length; i += 1) {
                var rows = snapshot.sheets[names[i]];
                if (!Array.isArray(rows) || !Array.isArray(rows[0])) continue;
                var index = rows[0].indexOf(column);
                if (index !== -1) return index;
            }
            return -1;
        }
        function snapshotRowsById(snapshot, includeSheet) {
            var map = Object.create(null);
            if (!snapshot || !snapshot.sheets || typeof snapshot.sheets !== 'object') return map;
            Object.keys(snapshot.sheets).forEach(function (sheetName) {
                var rows = snapshot.sheets[sheetName];
                if (!Array.isArray(rows) || rows.length < 2) return;
                var idIndex = normalizeSnapshotCells(rows[0]).indexOf('source_event_id');
                if (idIndex === -1) return;
                for (var i = 1; i < rows.length; i += 1) {
                    var cells = normalizeSnapshotCells(rows[i]);
                    if (!cells.length) continue;
                    var rawId = cells[idIndex] === undefined ? '' : cells[idIndex];
                    var key = includeSheet ? sheetName + '\u0000' + rawId : rawId;
                    if (!map[key]) map[key] = [];
                    map[key].push(cells.join('\t'));
                }
            });
            Object.keys(map).forEach(function (key) { map[key].sort(); });
            return map;
        }
        function tsvRowsById(tsv, idIndex) {
            var text = String(tsv).replace(/\r\n?/g, '\n');
            while (text.endsWith('\n')) text = text.slice(0, -1);
            if (!text) return null;
            var map = Object.create(null);
            var order = [];
            text.split('\n').forEach(function (line) {
                var cells = normalizeTsvLine(line);
                if (!cells.length) return;
                var rawId = cells[idIndex] === undefined ? '' : cells[idIndex];
                if (!map[rawId]) { map[rawId] = []; order.push(rawId); }
                map[rawId].push(cells.join('\t'));
            });
            if (!order.length) return null;
            Object.keys(map).forEach(function (key) { map[key].sort(); });
            return { map: map, firstId: order[0] };
        }
        function decodeSourceEventId(rawId) {
            if (rawId === undefined || rawId === null) return null;
            try {
                var decoded = JSON.parse(rawId);
                return typeof decoded === 'string' ? decoded : rawId;
            } catch (error) {
                return rawId;
            }
        }
        function compararLibros(actual, candidato) {
            var result = { missing: 0, changed: 0, added: 0 };
            if (!actual) return result;
            var actualSnapshot = snapshotByModel.get(actual);
            if (!actualSnapshot) return result;
            var candidateSnapshot = candidato ? snapshotByModel.get(candidato) : null;
            var before = snapshotRowsById(actualSnapshot, true);
            var after = snapshotRowsById(candidateSnapshot, true);
            Object.keys(before).forEach(function (id) {
                if (!Object.prototype.hasOwnProperty.call(after, id)) result.missing += 1;
                else if (before[id].length !== after[id].length || before[id].some(function (row, i) { return row !== after[id][i]; })) result.changed += 1;
            });
            Object.keys(after).forEach(function (id) {
                if (!Object.prototype.hasOwnProperty.call(before, id)) result.added += 1;
            });
            return result;
        }

        function confirmarSustitucion(candidato) {
            const activo = restaurarLibroCompartido();
            if (activo?.shared && !esCargaVigente(activo.importedAt)) {
                throw new Error('El libro de esta pestaña ha cambiado. Recarga la página antes de elegir otro archivo.');
            }
            const diff = compararLibros(activo?.bridgeReadModel, candidato);
            if (diff.missing || diff.changed) {
                var lineas = [];
                if (diff.missing) lineas.push(diff.missing === 1 ? 'Falta 1 acto del libro activo.' : 'Faltan ' + diff.missing + ' actos del libro activo.');
                if (diff.changed) lineas.push(diff.changed === 1 ? 'Cambia el contenido de 1 acto del libro activo.' : 'Cambia el contenido de ' + diff.changed + ' actos del libro activo.');
                const total = n => n === 1 ? '1 acto' : n + ' actos';
                const mensaje = lineas.join('\n') + '\n\nLibro activo · ' + total(activo.eventCount) + '\nArchivo seleccionado · ' +
                    total(candidato?.events?.length || 0) + '\n\n' +
                    'Si cambias de libro, podrían reaparecer gestiones ya cerradas o sustituirse datos ya guardados. No se modificará ningún archivo de Excel.\n\n' +
                    '¿Quieres cambiar al archivo seleccionado? Pulsa Cancelar para conservar el libro activo.';
                if (window.confirm(mensaje) !== true) return false;
            }
            return aceptarCambioLibro();
        }

        function compararActoConLibro(tsv, model) {
            try {
                if (typeof tsv !== 'string' || !tsv || !model) return { status: 'invalid', source_event_id: null };
                var snapshot = snapshotByModel.get(model);
                if (!snapshot) return { status: 'invalid', source_event_id: null };
                var idIndex = snapshotColumnIndex(snapshot, 'source_event_id');
                if (idIndex === -1) return { status: 'invalid', source_event_id: null };
                var tsvRows = tsvRowsById(tsv, idIndex);
                if (!tsvRows) return { status: 'invalid', source_event_id: null };
                var sourceRaw = tsvRows.firstId;
                var sourceId = decodeSourceEventId(sourceRaw);
                // Solo el libro de continuidad exige e indica hoja de destino al copiar.
                var continuity = model.metadata?.continuity_demo === true;
                var map = snapshotRowsById(snapshot, continuity);
                var actual = tsvRows.map[sourceRaw];
                var stored = map[sourceRaw];
                if (continuity) {
                    var keys = Object.keys(map).filter(function (key) { return key.endsWith('\u0000' + sourceRaw); });
                    if (!keys.length) return { status: 'absent', source_event_id: sourceId };
                    // Usar el servicio explícito del TSV con la misma regla del exportador.
                    var serviceIndex = snapshotColumnIndex(snapshot, 'service_label');
                    var service = JSON.parse(actual[0].split('\t')[serviceIndex]);
                    var sheet = window.FarmaciaBridgeV2Reader.openingSheet({ service_label: service });
                    if (!sheet || Object.keys(tsvRows.map).length !== 1) return { status: 'invalid', source_event_id: sourceId };
                    stored = map[sheet + '\u0000' + sourceRaw];
                    if (!stored || keys.length !== 1) {
                        var sheets = keys.map(function (key) { return key.split('\u0000')[0]; });
                        return { status: 'wrong_sheet', source_event_id: sourceId, expected_sheet: sheet, observed_sheets: sheets };
                    }
                }
                if (!stored) return { status: 'absent', source_event_id: sourceId };
                var same = actual.length === stored.length && actual.every(function (row, i) { return row === stored[i]; });
                return { status: same ? 'match' : 'different', source_event_id: sourceId };
            } catch (error) {
                return { status: 'invalid', source_event_id: null };
            }
        }

        function cerrarContextoLibro() {
            var runtime = window.FarmaciaPatientFlowRuntime;
            if (runtime && typeof runtime.clear === 'function') runtime.clear();
            if (runtime && typeof runtime.setDataPort === 'function') runtime.setDataPort(null);
        }

        function quitarLibroFarmacia() {
            if (!aceptarCambioLibro()) return;
            removeLibroCompartido();
            importStates.farmacia = null;
            cerrarContextoLibro();
            updateAllImportUi();
            emitImportEvent('farmacia', { cleared: true });
        }

        /* N5 (issue #368): an import that needs cross-page persistence cannot
           be declared active until that persistence is confirmed. The
           candidate is written to sessionStorage BEFORE it becomes the active
           source. On a write failure the import is rejected before any state
           mutation: no importStates entry, no in-memory fallback, no
           "Excel cargado" UI, no import event, and the previous valid source
           (if any) stays byte-for-byte intact. The caller surfaces the
           rejection message. Bridge v2 raw keeps its runtime_memory contract
           and never reaches this path (persistImportedDataset skips that
           format by design). */
        function activatePersistedImportState(kind, candidate) {
            if (kind === 'farmacia' && !confirmarSustitucion(null)) throw new Error('Cambio cancelado. Se conserva el libro actual.');
            candidate.storage = 'session_storage';
            if (!persistImportedDataset(kind, candidate)) {
                throw new Error('El navegador no pudo conservar el Excel cargado en el almacenamiento de sesión, necesario para mantener los datos al navegar entre pantallas. La importación se rechazó: no se ha activado ningún Excel nuevo.');
            }
            importStates[kind] = candidate;
            SESSION_STORAGE_FALLBACK[kind] = candidate;
            // #1139: un Excel de Farmacia de otro formato sustituye al libro compartido.
            if (kind === 'farmacia') {
                removeLibroCompartido();
                cerrarContextoLibro();
            }
            return candidate;
        }

        function formatImportStatus(kind) {
            var state = importStates[kind];
            if (state && state.format === 'farmacia_bridge_v2_raw' && state.bridgeReadModel) {
                return 'Excel Farmacia cargado · ' + state.rowCount + ' filas · ' + state.eventCount + ' actos · ' + state.patientCount + ' pacientes';
            }
            if (state?.renovaciones) return 'Excel Enfermería cargado · ' + state.rows.length + ' solicitudes · ' + state.renovaciones.length + ' recetas';
            if (!state || !Array.isArray(state.rows) || !state.rows.length) {
                return 'No se ha cargado Excel de ' + getKindLabel(kind);
            }
            return 'Excel ' + getKindLabel(kind) + ' cargado · ' + state.rows.length + ' registros';
        }

        function hasImportData(kind) {
            if (kind === 'farmacia') restaurarLibroCompartido();
            var state = importStates[kind];
            return !!(state && (state.renovaciones || (Array.isArray(state.rows) && state.rows.length) || (state.format === 'farmacia_bridge_v2_raw' && state.bridgeReadModel)));
        }

        function updateDbStatusIndicator() {
            var indicator = document.getElementById('dbStatusIndicator');
            if (!indicator) return;
            var labelEl = document.getElementById('dbStatusLabel');
            var timeEl = document.getElementById('dbStatusTime');
            var hasEnfermeria = hasImportData('enfermeria');
            var hasFarmacia = hasImportData('farmacia');
            if (labelEl) labelEl.textContent = 'Datos FH cargados';
            if (timeEl) {
                if (hasEnfermeria && hasFarmacia) {
                    timeEl.textContent = 'Enfermería + Farmacia';
                } else if (hasEnfermeria) {
                    timeEl.textContent = 'Enfermería cargada';
                } else if (hasFarmacia) {
                    timeEl.textContent = 'Farmacia cargada';
                }
            }
            if (hasEnfermeria || hasFarmacia) {
                indicator.classList.add('db-status-indicator--loaded');
            }
        }

        function updateImportUi(kind) {
            var statusEl = document.getElementById(kind === 'enfermeria' ? 'estadoCargaEnfermeria' : 'estadoCargaFarmacia');
            var detailsEl = document.getElementById(kind === 'enfermeria' ? 'detalleCargaEnfermeria' : 'detalleCargaFarmacia');
            var state = importStates[kind];
            if (statusEl) statusEl.textContent = formatImportStatus(kind);
            if (detailsEl) {
                if (!hasImportData(kind)) {
                    detailsEl.textContent = 'Sin importación local almacenada.';
                } else if (state.format === 'farmacia_bridge_v2_raw') {
                    detailsEl.textContent = state.shared === false
                        ? 'Disponible solo en esta página: el libro es demasiado grande para pasar a las demás. Al cambiar de página habrá que volver a cargarlo.'
                        : 'Disponible en todas las páginas de Farmacia de esta pestaña hasta que lo quites o cierres la pestaña.';
                } else {
                    detailsEl.textContent = '';
                }
            }
            if (kind === 'farmacia') {
                var incidencias = document.getElementById('fhPromsIncidencias');
                if (incidencias) {
                    var avisos = (state?.bridgeReadModel?.warnings || []).filter(function (a) { return a.code === 'INVALID_PROM'; });
                    incidencias.hidden = avisos.length === 0;
                    incidencias.textContent = avisos.length ? 'Cuestionarios excluidos de los resultados. Revisa el Excel original y vuelve a cargarlo. ' +
                        avisos.map(function (a) { return a.source_sheet + ', fila ' + a.physical_row_number + ' · ' + a.instrument + ' · ' + a.reason; }).join(' / ') : '';
                }
                var clearButton = document.getElementById('btnQuitarLibroFarmacia');
                if (clearButton) {
                    var hayLibro = hasImportData('farmacia');
                    clearButton.hidden = !hayLibro;
                    // .nx-boton declara display, que gana al atributo hidden:
                    // la clase .hidden (display:none) es la que lo oculta de verdad.
                    clearButton.classList.toggle('hidden', !hayLibro);
                }
            }
            updateDbStatusIndicator();
        }

        function updateAllImportUi() {
            updateImportUi('enfermeria');
            updateImportUi('farmacia');
        }

        function parseWorkbook(kind, workbook, fileName) {
            if (kind === 'enfermeria' && window.FarmaciaDemo && typeof window.FarmaciaDemo.resolveEnfermeriaV6ClinicalSheets === 'function') {
                // Enfermería v6 multisheet: resolver las hojas físicas UNA sola
                // vez (misma resolución que la detección) y validar todo antes
                // de tocar el estado previo. Un workbook inválido se rechaza con
                // error y conserva el Excel activo anterior.
                var v6Resolution = window.FarmaciaDemo.resolveEnfermeriaV6ClinicalSheets(workbook);
                if (v6Resolution && v6Resolution.status === 'ambiguous') {
                    // Duplicado de hoja clínica: rechazo fail-closed, nunca se
                    // ignora una hoja ambigua ni se cae a las ramas legacy.
                    throw new Error('Excel Enfermería v6 rechazado: ' + (v6Resolution.reason || 'hojas clínicas ambiguas.'));
                }
                if (!v6Resolution || !v6Resolution.ok) {
                    if (workbook.SheetNames.some(name => String(workbook.Sheets[name]?.D5?.v || '').trim() === 'Fecha inclusión')) {
                        throw new Error('Faltan hojas de servicio de Enfermería v11.1.');
                    }
                    // Conjunto incompleto de servicios: no es v6, se conserva
                    // la caída a las ramas INICIO_BIOLOGICO / legacy.
                } else {
                var v6SheetNames = window.FarmaciaDemo.getEnfermeriaV6ClinicalSheetNames();
                var v6SheetsRaw = [];
                for (var v6i = 0; v6i < v6SheetNames.length; v6i++) {
                    var v6PhysicalName = v6Resolution.sheets[v6SheetNames[v6i]];
                    if (!v6PhysicalName) continue;
                    var v6Sheet = workbook.Sheets[v6PhysicalName];
                    if (!v6Sheet) continue;
                    v6SheetsRaw.push({ name: v6SheetNames[v6i], source: v6Sheet, rows: XLSX.utils.sheet_to_json(v6Sheet, { header: 1, defval: '' }) });
                }
                const ingreso11 = v6SheetsRaw.some(esPlantilla11);
                if (ingreso11 && workbook.Workbook?.WBProps?.date1904) throw new Error('El libro usa el calendario 1904. Selecciona la plantilla original.');
                var v6Collected = ingreso11 ? leerEnfermeria11(v6SheetsRaw) : window.FarmaciaDemo.collectEnfermeriaV6Candidates(v6SheetsRaw);
                if (!v6Collected || !v6Collected.ok) {
                    throw new Error('Excel Enfermería v6 rechazado: ' + (v6Collected && v6Collected.reason ? v6Collected.reason : 'estructura no válida.'));
                }
                var v6Candidates = v6Collected.rows;
                var v6MappedFields = {
                    cip: 'cip_demo_o_hash',
                    nombre: 'paciente_nombre',
                    servicio: 'servicio_origen',
                    patologia: 'patologia_indicacion',
                    farmaco: 'farmaco_solicitado',
                    fecha: ingreso11 ? null : 'fecha_alta'
                };
                var v6State = {
                    kind: kind,
                    format: ingreso11 ? 'enfermeria_v11_1' : 'enfermeria_v6_multisheet',
                    sourceLabel: 'Enfermería',
                    fileName: fileName || '',
                    importedAt: new Date().toISOString(),
                    sheetName: ingreso11 ? 'ENFERMERIA_V11_1' : 'ENFERMERIA_V6_MULTISHEET',
                    rowCount: v6Candidates.length,
                    headers: v6Candidates.length ? Object.keys(v6Candidates[0]) : [],
                    mappedFields: v6MappedFields,
                    unrecognizedHeaders: [],
                    renovaciones: ingreso11 ? leerRespuestasRen(workbook) : null,
                    rows: v6Candidates
                };
                activatePersistedImportState(kind, v6State);
                updateAllImportUi();
                emitImportEvent(kind, { state: v6State });
                return v6State;
                }
            }
            if (kind === 'enfermeria' && window.FarmaciaDemo && typeof window.FarmaciaDemo.isEnfermeriaInicioBiologicoWorkbook === 'function'
                && window.FarmaciaDemo.isEnfermeriaInicioBiologicoWorkbook(workbook)) {
                // Enfermería: usar adaptador específico
                var sheetNames = workbook.SheetNames;
                var allCandidates = [];
                var sheetNameUsed = '';
                for (var si = 0; si < sheetNames.length; si++) {
                    var sn = sheetNames[si];
                    var sheet = workbook.Sheets[sn];
                    var rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
                    var candidates = window.FarmaciaDemo.parseEnfermeriaInicioBiologicoSheet(rawRows, sn);
                    if (candidates.length > 0) {
                        allCandidates = allCandidates.concat(candidates);
                        if (!sheetNameUsed) sheetNameUsed = sn;
                    }
                }
                var mappedFields = {
                    cip: 'cip_demo_o_hash',
                    nombre: 'paciente_nombre',
                    servicio: 'servicio_origen',
                    patologia: 'patologia_indicacion',
                    farmaco: 'farmaco_solicitado'
                };
                var state = {
                    kind: kind,
                    sourceLabel: 'Enfermería',
                    fileName: fileName || '',
                    importedAt: new Date().toISOString(),
                    sheetName: sheetNameUsed || (sheetNames.length > 0 ? sheetNames[0] : ''),
                    rowCount: allCandidates.length,
                    headers: allCandidates.length ? Object.keys(allCandidates[0]) : [],
                    mappedFields: mappedFields,
                    unrecognizedHeaders: [],
                    rows: allCandidates
                };
                activatePersistedImportState(kind, state);
                updateAllImportUi();
                emitImportEvent(kind, { state: state });
                return state;
            }

            if (kind === 'farmacia') {
                if (!window.FarmaciaBridgeV2Reader || typeof window.FarmaciaBridgeV2Reader.readWorkbook !== 'function') {
                    throw new Error('FarmaciaBridgeV2Reader no está disponible.');
                }
                var importedAt = new Date().toISOString();
                var bridgeReadModel = window.FarmaciaBridgeV2Reader.readWorkbook(workbook, {
                    fileName: fileName || '',
                    importedAt: importedAt
                });
                if (bridgeReadModel) {
                    var bridgeSnapshot = window.FarmaciaBridgeV2Reader.snapshotWorkbook(workbook);
                    snapshotByModel.set(bridgeReadModel, bridgeSnapshot);
                    if (!confirmarSustitucion(bridgeReadModel)) {
                        const cancelacion = new Error('Cambio cancelado. Se conserva el libro activo.');
                        cancelacion.code = 'FH_CAMBIO_CANCELADO';
                        throw cancelacion;
                    }
                    var dataPort = null;
                    if (window.FarmaciaRawExcelDataSource && typeof window.FarmaciaRawExcelDataSource.create === 'function'
                        && window.FarmaciaPatientFlowRuntime && typeof window.FarmaciaPatientFlowRuntime.setDataPort === 'function') {
                        dataPort = window.FarmaciaRawExcelDataSource.create(bridgeReadModel);
                    }
                    var libroCompartido = guardarLibroCompartido(workbook, fileName || '', importedAt, bridgeReadModel, bridgeSnapshot);
                    cerrarContextoLibro();
                    if (dataPort) window.FarmaciaPatientFlowRuntime.setDataPort(dataPort);
                    var bridgeState = {
                        kind: 'farmacia',
                        format: 'farmacia_bridge_v2_raw',
                        sourceLabel: 'Farmacia',
                        fileName: fileName || '',
                        importedAt: importedAt,
                        rowCount: bridgeReadModel.metadata.row_count,
                        eventCount: bridgeReadModel.metadata.event_count,
                        patientCount: bridgeReadModel.metadata.patient_count,
                        bridgeReadModel: bridgeReadModel,
                        dataPort: dataPort,
                        storage: 'runtime_memory',
                        shared: libroCompartido
                    };
                    safeRemoveSessionStorage(IMPORT_STORAGE_KEYS[kind]);
                    importStates[kind] = bridgeState;
                    updateAllImportUi();
                    emitImportEvent(kind, { format: bridgeState.format, state: bridgeState });
                    return bridgeState;
                }
            }

            // Generic import (Farmacia u otros)
            /* Issue #366 multisheet FH reading: the legacy Farmacia path
               must not stay limited to the first sheet. Relevant records
               from 01_DERMA / 02_REUMA / 03_DIGESTIVO are collected with
               their service/sheet provenance. 04_ONCO is NOT new scope:
               it is not read here (existing compatibility preserved).
               Workbooks without these service sheets keep the legacy
               first-sheet behavior unchanged. */
            var FARMACIA_SERVICE_SHEET_NAMES = ['01_DERMA', '02_REUMA', '03_DIGESTIVO'];
            var farmaciaServiceSheets = kind === 'farmacia'
                ? (workbook.SheetNames || []).filter(function (name) {
                    return FARMACIA_SERVICE_SHEET_NAMES.indexOf(String(name)) !== -1;
                })
                : [];
            var firstSheetName = workbook.SheetNames[0];
            var rows = [];
            var headers = [];
            if (farmaciaServiceSheets.length) {
                firstSheetName = farmaciaServiceSheets.join(', ');
                farmaciaServiceSheets.forEach(function (farmaciaSheetName) {
                    var farmaciaSheet = workbook.Sheets[farmaciaSheetName];
                    var farmaciaSheetRows = XLSX.utils.sheet_to_json(farmaciaSheet, { defval: '' });
                    farmaciaSheetRows.forEach(function (farmaciaRow) {
                        if (farmaciaRow && typeof farmaciaRow === 'object') {
                            farmaciaRow.servicio_hoja = farmaciaSheetName;
                        }
                        rows.push(farmaciaRow);
                    });
                });
                headers = rows.length ? Object.keys(rows[0]) : [];
            } else {
                var sheet = workbook.Sheets[firstSheetName];
                rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
                headers = rows.length ? Object.keys(rows[0]) : [];
            }
            var inferred = inferFieldMapping(headers);
            var state = {
                kind: kind,
                sourceLabel: getKindLabel(kind),
                fileName: fileName || '',
                importedAt: new Date().toISOString(),
                sheetName: firstSheetName || '',
                rowCount: rows.length,
                headers: headers,
                mappedFields: inferred.mapping,
                unrecognizedHeaders: inferred.unrecognizedHeaders,
                rows: rows
            };
            activatePersistedImportState(kind, state);
            updateAllImportUi();
            emitImportEvent(kind, { state: state });
            return state;
        }

        function importFile(kind, file) {
            return new Promise(function (resolve, reject) {
                if (!file) {
                    reject(new Error('No se ha seleccionado archivo.'));
                    return;
                }
                var catalog = window.FarmaciaCatalog;
                catalog.ensureXLSX(function () {
                    var reader = new FileReader();
                    reader.onload = function (event) {
                        try {
                            var workbook = XLSX.read(new Uint8Array(event.target.result), { type: 'array', sheetStubs: kind === 'enfermeria' });
                            if (kind === 'farmacia') {
                                const check = window.FarmaciaBridgeV2Reader.inspectWorkbook(workbook);
                                if (check.kind !== 'bridge_v2' || check.headerColumnCount !== 168) {
                                    throw new Error('Usa la plantilla de Farmacia de 168 columnas disponible en Inicio. No se convierte el archivo.');
                                }
                            }
                            resolve(parseWorkbook(kind, workbook, file.name));
                        } catch (err) {
                            reject(err);
                        }
                    };
                    reader.onerror = function () {
                        reject(new Error('Error al leer el archivo.'));
                    };
                    reader.readAsArrayBuffer(file);
                }, function (errMsg) {
                    reject(new Error(errMsg));
                });
            });
        }

        function initImportPanel() {
            var wiring = [
                { kind: 'enfermeria', buttonId: 'btnCargarExcelEnfermeria', inputId: 'inputExcelEnfermeria' },
                { kind: 'farmacia', buttonId: 'btnCargarExcelFarmacia', inputId: 'inputExcelFarmacia' }
            ];
            wiring.forEach(function (item) {
                var button = document.getElementById(item.buttonId);
                var input = document.getElementById(item.inputId);
                if (!button || !input) return;
                button.addEventListener('click', function () {
                    input.click();
                });
                input.addEventListener('change', function (event) {
                    var file = event.target.files && event.target.files[0];
                    if (!file) return;
                    var previousState = importStates[item.kind];
                    importFile(item.kind, file)
                        .then(function () {
                            input.value = '';
                        })
                        .catch(function (err) {
                            var statusEl = document.getElementById(item.kind === 'enfermeria' ? 'estadoCargaEnfermeria' : 'estadoCargaFarmacia');
                            var errorMessage = err.message || err;
                            if (statusEl && err.code === 'FH_CAMBIO_CANCELADO') {
                                statusEl.textContent = 'Cambio cancelado. ' + formatImportStatus(item.kind);
                            } else if (statusEl && previousState) {
                                var separator = /[.!?]$/.test(String(errorMessage)) ? ' ' : '. ';
                                statusEl.textContent = 'Nuevo archivo rechazado: ' + errorMessage + separator + 'Sigue activo el Excel anterior: ' + (previousState.fileName || 'archivo previamente cargado') + '.';
                            } else if (statusEl) {
                                statusEl.textContent = 'Error al cargar Excel de ' + getKindLabel(item.kind) + ': ' + errorMessage;
                            }
                            input.value = '';
                        });
                });
            });
            var clearButton = document.getElementById('btnQuitarLibroFarmacia');
            if (clearButton) clearButton.addEventListener('click', quitarLibroFarmacia);
            updateAllImportUi();
        }

        function getImportedPatients() {
            var items = [];
            Object.keys(importStates).forEach(function (kind) {
                var state = importStates[kind];
                if (state && state.format === 'farmacia_bridge_v2_raw') return;
                if (!state || !Array.isArray(state.rows)) return;
                state.rows.forEach(function (row, index) {
                    var candidate = buildImportedPatientCandidate(row, state.mappedFields || {}, state.sourceLabel || getKindLabel(kind), index);
                    if (candidate) items.push(candidate);
                });
            });
            return items;
        }

        function findImportedPatientByCip(cip) {
            var patients = getImportedPatients();
            var target = String(cip || '').trim().toUpperCase();
            for (var i = 0; i < patients.length; i++) {
                if (String(patients[i].cip || '').trim().toUpperCase() === target) return patients[i];
            }
            return null;
        }

        // Una pantalla restaurada por el navegador puede conservar el modelo anterior en memoria.
        function esCargaVigente(importedAt) {
            var state = importStates.farmacia;
            if (!state || !importedAt || state.importedAt !== importedAt || !state.bridgeReadModel) return false;
            if (!state.shared) return true;
            try {
                var copy = JSON.parse(window.sessionStorage.getItem(LIBRO_COMPARTIDO_KEY) || 'null');
                return !!copy && copy.imported_at === importedAt;
            } catch (error) { return false; }
        }

        function getBridgeReadModel() {
            restaurarLibroCompartido();
            var state = importStates.farmacia;
            return state && state.format === 'farmacia_bridge_v2_raw' ? state.bridgeReadModel || null : null;
        }

        /* #1141: identidad declarada del libro compartido. Con lector, sale del
           read model activo; sin lector (páginas que no lo cargan), de la copia
           guardada con el mismo libro. Solo identidad: nunca datos clínicos. */
        function getSharedBookIdentities() {
            restaurarLibroCompartido();
            var state = importStates.farmacia;
            if (state && state.format === 'farmacia_bridge_v2_raw' && state.bridgeReadModel) {
                return declaredBookIdentities(state.bridgeReadModel);
            }
            var raw = null;
            try { raw = window.sessionStorage.getItem(LIBRO_COMPARTIDO_KEY); } catch (error) { raw = null; }
            if (!raw) return [];
            var copia = null;
            try { copia = JSON.parse(raw); } catch (error) { copia = null; }
            return copia && Array.isArray(copia.identities) ? copia.identities : [];
        }

        function clearTransientPatientImports() {
            importStates.enfermeria = null;
            delete SESSION_STORAGE_FALLBACK.enfermeria;
            safeRemoveSessionStorage(IMPORT_STORAGE_KEYS.enfermeria);
            updateAllImportUi();
        }

        document.addEventListener('DOMContentLoaded', function () {
            restaurarLibroCompartido();
            initImportPanel();
            if (window.FarmaciaPatientFlowRuntime && typeof window.FarmaciaPatientFlowRuntime.decorateLinks === 'function') {
                window.FarmaciaPatientFlowRuntime.decorateLinks(document);
            }
        });

        return {
            getState: function (kind) {
                if (kind === 'farmacia') restaurarLibroCompartido();
                return importStates[kind] || null;
            },
            getImportedPatients: getImportedPatients,
            getBridgeReadModel: getBridgeReadModel,
            esCargaVigente: esCargaVigente,
            getSharedBookIdentities: getSharedBookIdentities,
            hasImportData: hasImportData,
            restaurarLibroCompartido: restaurarLibroCompartido,
            quitarLibroFarmacia: quitarLibroFarmacia,
            clearTransientPatientImports: clearTransientPatientImports,
            findImportedPatientByCip: findImportedPatientByCip,
            parseWorkbook: parseWorkbook,
            importFile: importFile,
            formatImportStatus: formatImportStatus,
            compararLibros: compararLibros,
            compararActoConLibro: compararActoConLibro
        };
    })();


    /* ── Visibilidad Enfermería WO8.1c.5 ─────────────────────────────── */

    /**
     * Normaliza un valor de campo prebiológico de Enfermería a etiqueta legible en español.
     */
    function normalizeEnfermeriaFieldValue(value) {
        var v = String(value || '').trim().toUpperCase();
        if (!v || v === '—' || v === '') return 'No informado';
        if (v === 'OK' || v === 'COMPLETO' || v === 'COMPLETADA' || v === 'COMPLETADO') return 'Completo';
        if (v === 'NEGATIVO' || v === 'NEGATIVA' || v === 'NEGATIVOS') return 'Completo';
        if (v === 'NO PRECISA' || v === 'NO_PRECISA' || v === 'NO APLICA' || v === 'N/A' || v === 'NA') return 'No precisa';
        if (v.indexOf('PENDIENT') !== -1) return 'Pendiente';
        if (v.indexOf('BLOQUEO') !== -1 || v.indexOf('ALTERADA') !== -1) return 'Bloqueo';
        if (v.indexOf('POSITIV') !== -1) return 'Positivo';
        return v.charAt(0).toUpperCase() + v.slice(1).toLowerCase();
    }

    /**
     * Determina el campo de estado individual de un badge prebiológico.
     * 'completo' y 'no_precisa' cuentan como OK (no bloqueo).
     * 'pendiente' y 'bloqueo' cuentan como pendiente/bloqueo.
     */
    function getEnfermeriaFieldStatus(value) {
        var v = String(value || '').trim().toUpperCase();
        if (!v || v === '—') return 'no_informado';
        if (v === 'OK' || v === 'COMPLETO' || v === 'COMPLETADA' || v === 'COMPLETADO') return 'completo';
        if (v === 'NEGATIVO' || v === 'NEGATIVOS' || v === 'NEGATIVA') return 'completo';
        if (v === 'NO PRECISA' || v === 'NO_PRECISA') return 'no_aplica';
        if (v.indexOf('PENDIENT') !== -1) return 'pendiente';
        if (v.indexOf('BLOQUEO') !== -1 || v.indexOf('ALTERADA') !== -1) return 'bloqueo';
        if (v.indexOf('POSITIV') !== -1) return 'alerta';
        return 'no_informado';
    }

    /**
     * Obtiene los badges de estado prebiológico para un paciente de Enfermería.
     * Solo incluye campos con datos (ignora vacíos).
     * No incluye Hemograma, Bioquímica ni Analítica reciente (no existen en plantilla Enfermería).
     */
    function detalleEnfermeria11(patient) {
        if (patient?.tipo_origen !== 'enfermeria_v11_1') return [];
        return CAMPOS_ENF11.slice(3,20).map((key,j) => ({
            key, label: CABECERA_ENF11[j+3], display: patient[key] || 'Sin informar'
        }));
    }

    function getEnfermeriaBadges(patient) {
        if (patient?.tipo_origen === 'enfermeria_v11_1') {
            return detalleEnfermeria11(patient).filter(f => ['motivo_vigilancia','apto_iniciar_desde'].includes(f.key) && patient[f.key])
                .map(f => ({ ...f, value:patient[f.key], status:'pending' }));
        }
        if (!patient) return [];
        var badges = [];
        var fields = [
            { key: 'analitica_estado', label: 'Analítica' },
            { key: 'mantoux_estado', label: 'Mantoux' },
            { key: 'igra_estado', label: 'IGRA' },
            { key: 'vhb_estado', label: 'VHB' },
            { key: 'vhc_estado', label: 'VHC' },
            { key: 'vih_estado', label: 'VIH' },
            { key: 'medicina_preventiva_estado', label: 'Med. Preventiva' }
        ];
        for (var i = 0; i < fields.length; i++) {
            var val = patient[fields[i].key];
            if (!val || String(val).trim() === '') continue;
            var display = normalizeEnfermeriaFieldValue(val);
            var status = getEnfermeriaFieldStatus(val);
            if (status === 'completo' || status === 'no_aplica') continue; // OK items no se muestran como badge
            badges.push({ label: fields[i].label, value: val, display: display, status: status });
        }
        return badges;
    }

    /**
     * Retorna todos los pacientes de Enfermería visibles en el Hub.
     * No filtra por estado de validación — todos los casos prebiológicos se muestran.
     */
    function getEnfermeriaVisiblePatients() {
        var all = getAvailablePatients();
        return all.filter(function (patient) {
            if (!patient) return false;
            if (patient.origen_solicitud === 'enfermeria') return true;
            if (patient.tipo_origen === 'enfermeria_inicio_biologico') return true;
            if (patient.source_type === 'ENFERMERIA') return true;
            return false;
        });
    }

    /**
     * Determina si un paciente proviene del circuito Enfermería / Inicio Biológico.
     */
    function isEnfermeriaPatient(patient) {
        if (!patient) return false;
        if (patient.origen_solicitud === 'enfermeria') return true;
        if (patient.tipo_origen === 'enfermeria_inicio_biologico') return true;
        if (patient.source_type === 'ENFERMERIA') return true;
        var source = String(patient.importSource || '').toLowerCase();
        if (source.indexOf('enfermer') !== -1) return true;
        return false;
    }

    function resolvePatientContextSwitch(currentCip, requestedCip, hasContext, confirmed) {
        var current = String(currentCip || '').trim().toUpperCase();
        var requested = String(requestedCip || '').trim().toUpperCase();
        if (current && current === requested) return { action: 'same', cip: currentCip };
        if (hasContext && confirmed === undefined) return { action: 'confirm', cip: requestedCip };
        if (hasContext && confirmed === false) return { action: 'cancel', cip: currentCip };
        return { action: 'switch', cip: requestedCip };
    }

    /* F4.3 (TRAIN 09 #471): async application read operation for page
       coordinators. Resolution order is explicit and commit-free:
       1. current V2 session envelope product (never re-committed, never
          re-derived);
       2. legacy coexistence lookup INSIDE this seam (findAvailablePatientByCip
          already merges the session patient like the published population
          view);
       3. fail-closed V2 facade classification when the published read modules
          and a data port are available — statuses only, never a commit, never
          a second clinical copy.
       Missing data stays missing: no heuristic reconciliation by name, no
       fallback by drug/service/date, and no silent legacy retry after a V2
       classification. The returned context keeps the published
       getQueryContext shape so migrated pages render exactly the same
       visible states; `read_status`/`read_source`/`read_error_code` carry the
       finer typed statuses for governance and tests. */
    function readFacadeCapability() {
        if (window.FarmaciaDataImports && typeof window.FarmaciaDataImports.restaurarLibroCompartido === 'function') {
            window.FarmaciaDataImports.restaurarLibroCompartido();
        }
        var runtime = window.FarmaciaPatientFlowRuntime;
        if (!runtime || typeof runtime.getDataPort !== 'function' || typeof runtime.createPatientReadFacade !== 'function') return null;
        var dataPort = runtime.getDataPort();
        if (!dataPort || typeof dataPort.findIdentifierCandidatesByValue !== 'function') return null;
        var facade = null;
        try {
            facade = runtime.createPatientReadFacade();
        } catch (error) {
            facade = null;
        }
        if (!facade || typeof facade.resolvePatient !== 'function') return null;
        return { dataPort: dataPort, facade: facade };
    }

    function sessionEnvelopePatient() {
        var runtime = window.FarmaciaPatientFlowRuntime;
        var envelope = runtime && typeof runtime.getCurrentEnvelope === 'function' ? runtime.getCurrentEnvelope() : null;
        return envelope && envelope.patient_projection ? { envelope: envelope, patient: envelope.patient_projection.patient } : null;
    }

    /* F4.3 (TRAIN 09 #472): SYNC coexistence read for the published sync
       export surfaces whose signature cannot become async without changing
       published behavior. Same legacy coexistence lookup inside the seam with
       typed statuses; no V2 classification (that stays async-only in
       readPatientByCip) and no commit. */
    /* F4.3 (TRAIN 09 #472): SYNC context read for the published sync page
       surfaces whose interaction contract (search/export) is synchronous and
       whose published checkers inject doubles at this boundary. Same
       getQueryContext semantics, published under the application read seam
       name; the async V2 operation (readPatientContext) remains the init-time
       read. */
    function readQueryContextSync() {
        return getQueryContext();
    }

    /* F4.3 (TRAIN 09.1 #476): SYNC population reads for the published sync
       activity surface whose interaction contract (activity cards + pending
       panel render) is synchronous. Same legacy coexistence population merge
       inside the seam, published under the application read seam names; the
       coordinator never calls the legacy population helpers directly. Commit-
       free: reading the population never writes the session, never builds a
       second clinical copy and never fabricates a cohort. */
    function readAvailablePatientsSync() {
        return getAvailablePatients();
    }

    function readPendingValidationPatientsSync() {
        return getPendingValidationPatients();
    }

    // R29. Consultar el libro también cuando se pasa del CIP al formulario
    // con Tab. Seleccionar al paciente aquí sustituiría la captura manual.
    function readFirstVisitHistorySync(cip) {
        var target = String(cip || '').trim();
        if (!target) return null;
        try {
            if (!window.FarmaciaDataImports?.getBridgeReadModel?.()) return null;
            var port = window.FarmaciaPatientFlowRuntime.getDataPort();
            var candidates = port.findIdentifierCandidatesByValue(target);
            if (!candidates.length) return null;
            if (candidates.length !== 1) return { status: 'ambiguous' };
            var patientId = candidates[0].patient_id;
            var decisions = port.getLatestRequestValidation(patientId);
            var visits = port.getVisitsAndLines(patientId);
            if (!decisions || !visits) return { status: 'unavailable' };
            return {
                status: 'loaded',
                validations: decisions.validations || [],
                hasFirstVisit: !!visits.latest_first_visit
            };
        } catch (error) {
            return { status: 'unavailable' };
        }
    }

    function readPatientByCipSync(cip) {
        var target = String(cip || '').trim();
        if (!target) return { status: 'no_cip', patient: null, source: null, patient_id: null, errorCode: null };
        var merged = findAvailablePatientByCip(target);
        if (!merged) return { status: 'not_found', patient: null, source: null, patient_id: null, errorCode: null };
        var current = sessionEnvelopePatient();
        var sessionMatch = current && current.patient
            && String(current.patient.cip || '').trim().toUpperCase() === target.toUpperCase();
        return {
            status: 'loaded',
            patient: merged,
            source: sessionMatch ? 'current_patient_session' : 'legacy_coexistence',
            patient_id: sessionMatch ? current.envelope.patient_id : null,
            errorCode: null
        };
    }

    /* #1141: el libro Bridge compartido (#1139) no forma parte de la
       población legacy, y su única proyección de paciente es la del runtime
       (la misma que usa la búsqueda de la portada). Abrir por puntero o
       enlace un paciente del libro ES seleccionarlo: se reutiliza el único
       sitio de construcción del paciente (runtime.selectByCip), nunca una
       segunda copia clínica. Sin libro cargado, sin runtime o con una sesión
       de paciente ya abierta no se toca nada. */
    function readBridgeBookPatient(cip) {
        var imports = window.FarmaciaDataImports;
        if (!imports || typeof imports.getBridgeReadModel !== 'function') return null;
        var readModel = null;
        try {
            readModel = imports.getBridgeReadModel();
        } catch (problem) {
            readModel = null;
        }
        if (!readModel) return null;
        var runtime = window.FarmaciaPatientFlowRuntime;
        if (!runtime || typeof runtime.selectByCip !== 'function') return null;
        if (sessionEnvelopePatient()) return null;
        var selected = null;
        try {
            selected = runtime.selectByCip(cip);
        } catch (problem) {
            selected = null;
        }
        if (!selected) return null;
        if (selected.status === 'ambiguous') {
            return { status: 'ambiguous', patient: null, source: 'v2_facade', patient_id: null, errorCode: 'IDENTIFIER_AMBIGUOUS' };
        }
        if (selected.status !== 'selected' || !selected.patient) return null;
        return {
            status: 'loaded',
            patient: selected.patient,
            source: 'bridge_book',
            patient_id: selected.envelope ? selected.envelope.patient_id : null,
            errorCode: null
        };
    }

    /* Deuda 12-12 (Sil): Seguimiento y Primera visita buscan también en el
       libro cargado. Misma lectura que readBridgeBookPatient (runtime
       selectByCip es el único sitio de construcción del paciente), pero
       aquí el usuario ya confirmó el cambio de paciente en la página: se
       descartan los cambios pendientes en vez de devolver null. */
    function openBridgeBookPatientSync(cip) {
        var imports = window.FarmaciaDataImports;
        if (!imports || typeof imports.getBridgeReadModel !== 'function') return null;
        var readModel = null;
        try {
            readModel = imports.getBridgeReadModel();
        } catch (problem) {
            readModel = null;
        }
        if (!readModel) return null;
        var runtime = window.FarmaciaPatientFlowRuntime;
        if (!runtime || typeof runtime.selectByCip !== 'function') return null;
        var selected = null;
        try {
            selected = runtime.selectByCip(cip, { discardPendingChanges: true });
        } catch (problem) {
            selected = null;
        }
        if (!selected) return null;
        if (selected.status === 'ambiguous') {
            return { status: 'ambiguous', patient: null, source: 'v2_facade', patient_id: null, errorCode: 'IDENTIFIER_AMBIGUOUS' };
        }
        if (selected.status !== 'selected' || !selected.patient) return null;
        return {
            status: 'loaded',
            patient: selected.patient,
            source: 'bridge_book',
            patient_id: selected.envelope ? selected.envelope.patient_id : null,
            errorCode: null
        };
    }

    /* F4.3 (TRAIN 09 #472): async read of ONE patient by an explicit CIP
       value. Same resolution order and typed statuses as readPatientContext,
       except #1141: a patient of the shared Bridge book is opened through
       runtime.selectByCip (that one commits the selection).
       Page coordinators use this for supported in-page
       CIP-search interactions instead of direct population lookups. */
    async function readPatientByCip(cip) {
        var target = String(cip || '').trim();
        if (!target) return { status: 'no_cip', patient: null, source: null, patient_id: null, errorCode: null };
        var merged = findAvailablePatientByCip(target);
        if (merged) {
            var current = sessionEnvelopePatient();
            var sessionMatch = current && current.patient
                && String(current.patient.cip || '').trim().toUpperCase() === target.toUpperCase();
            return {
                status: 'loaded',
                patient: merged,
                source: sessionMatch ? 'current_patient_session' : 'legacy_coexistence',
                patient_id: sessionMatch ? current.envelope.patient_id : null,
                errorCode: null
            };
        }
        var bridgeBook = readBridgeBookPatient(target);
        if (bridgeBook) return bridgeBook;
        return await classifyUnresolvedCip(target);
    }

    async function classifyUnresolvedCip(cip) {
        var target = String(cip || '').trim();
        var notFound = { status: 'not_found', patient: null, source: null, patient_id: null, errorCode: null };
        var capability = readFacadeCapability();
        if (!capability) return notFound;
        var candidates;
        try {
            candidates = capability.dataPort.findIdentifierCandidatesByValue(target);
        } catch (error) {
            candidates = null;
        }
        if (!Array.isArray(candidates) || candidates.length === 0) return notFound;
        if (candidates.length > 1) {
            return { status: 'ambiguous', patient: null, source: 'v2_facade', patient_id: null, errorCode: 'IDENTIFIER_AMBIGUOUS' };
        }
        var outcome = null;
        try {
            outcome = await capability.facade.resolvePatient(candidates[0].identifier_system, candidates[0].identifier_value);
        } catch (error) {
            outcome = null;
        }
        var state = outcome && outcome.state;
        if (state === 'unavailable') {
            return { status: 'unavailable', patient: null, source: 'v2_facade', patient_id: null, errorCode: outcome.errorCode || 'SOURCE_METHOD_UNAVAILABLE' };
        }
        if (state === 'ambiguous') {
            return { status: 'ambiguous', patient: null, source: 'v2_facade', patient_id: null, errorCode: outcome.errorCode || 'IDENTIFIER_AMBIGUOUS' };
        }
        /* The V2 source may know the identifier, but the page projection stays
           session/legacy-only during coexistence: the read operation never
           commits a patient and never builds a second clinical copy. */
        return notFound;
    }

    async function readPatientContext(options) {
        var settings = options || {};
        var params = new URLSearchParams(window.location.search);
        var runtime = window.FarmaciaPatientFlowRuntime;
        var runtimePatient = runtime && typeof runtime.getCurrentPatient === 'function' ? runtime.getCurrentPatient() : null;
        var restarted = runtime && typeof runtime.getResolutionStatus === 'function' && runtime.getResolutionStatus() === 'restarted';
        /* #714 tramo 1: tras el runtime, el puntero de sessionStorage puede
           llevar el paciente cuando la dirección ya está limpia. */
        var pointerNow = window.FarmaciaPatientPointer ? window.FarmaciaPatientPointer.read() : null;
        var sid = restarted ? '' : String(params.get('solicitud_id') || '').trim();
        /* #1141: con solicitud_id en la dirección, el puntero guardado (último
           paciente abierto) no cuenta: la solicitud manda. */
        var cip = (restarted ? '' : (params.get('cip') || params.get('id') || (!sid && pointerNow && pointerNow.cip) || (runtimePatient && runtimePatient.cip) || '')).trim();
        var hasExplicitCip = !!cip;
        var resolved = { status: 'no_cip', patient: null, source: null, patient_id: null, errorCode: null };
        if (sid) {
            /* N4 identity rule preserved: a solicitud_id resolves exactly its
               own record or nothing; the transported CIP must match it. */
            var sidPatient = findAvailablePatientBySolicitudId(sid);
            if (sidPatient && cip && String(sidPatient.cip || '').trim().toUpperCase() !== String(cip).trim().toUpperCase()) {
                sidPatient = null;
            }
            /* #1141: la solicitud encontrada aporta su CIP. */
            if (sidPatient && !cip) cip = String(sidPatient.cip || '').trim();
            resolved = sidPatient
                ? { status: 'loaded', patient: sidPatient, source: 'legacy_coexistence', patient_id: null, errorCode: null }
                : { status: 'not_found', patient: null, source: null, patient_id: null, errorCode: null };
        } else if (cip) {
            resolved = await readPatientByCip(cip);
        }
        if (resolved.status === 'no_cip' && settings.demoFallbackCip) {
            var demoPatient = findAvailablePatientByCip(String(settings.demoFallbackCip));
            if (demoPatient) {
                resolved = { status: 'no_cip', patient: demoPatient, source: 'legacy_coexistence', patient_id: null, errorCode: null };
            }
        }
        var patient = resolved.patient;
        var patientFound = !!patient;
        return {
            cip: cip,
            solicitud_id: sid,
            servicio: restarted ? '' : (params.get('servicio') || (patientFound ? patient.servicio : '') || ''),
            servicioSlug: restarted ? '' : (params.get('servicio') || (patientFound ? patient.servicioSlug : '') || ''),
            patologia: restarted ? '' : (params.get('patologia') || (pointerNow && pointerNow.cip === cip ? pointerNow.patologia : '') || (patientFound ? patient.patologia : '') || ''),
            entrada: restarted ? '' : (params.get('entrada') || ''),
            patient: patient,
            hasExplicitCip: hasExplicitCip,
            patientNotFound: hasExplicitCip && !patientFound,
            status: resolved.status,
            source: resolved.source,
            patient_id: resolved.patient_id,
            errorCode: resolved.errorCode
        };
    }

    /* F4.3 (TRAIN 09 #471): the versioned demo longitudinal dataset is loaded
       behind this seam only; page coordinators never fetch the source
       themselves. The promise rejects with DEMO_DATASET_UNAVAILABLE on a
       non-ok response and never fabricates a dataset. */
    var LONGITUDINAL_DEMO_DATASET_URL = 'data/demo/farmacia/farmacia_longitudinal_demo_v0_3.json';

    function loadLongitudinalDemoDataset() {
        if (window.FARMACIA_MODO && window.FARMACIA_MODO.pacientesDemo === false) {
            return Promise.reject(new Error('DEMO_DATASET_UNAVAILABLE'));
        }
        return fetch(LONGITUDINAL_DEMO_DATASET_URL, { cache: 'no-cache' }).then(function (response) {
            if (!response.ok) throw new Error('DEMO_DATASET_UNAVAILABLE');
            return response.json();
        });
    }

    window.FarmaciaDemo = {
        patients,
        profesionales,
        patologiaPorServicio, indicacionesVisita, restoreVisitChoice, visibleVisitChoice,
        qs,
        qsa,
        getQueryContext,
        readQueryContextSync,
        readAvailablePatientsSync,
        readPendingValidationPatientsSync,
        readPatientContext,
        readPatientByCip,
        readPatientByCipSync,
        readFirstVisitHistorySync,
        openBridgeBookPatientSync,
        loadLongitudinalDemoDataset,
        makeContextUrl,
        setPatientLink,
        goToPatient,
        consumePendingSearch,
        setText,
        setValue,
        clearChildren,
        createField,
        renderFields,
        appendIconText,
        populateSelect,
        statusClass,
        STATES,
        DEMO_SESSION_NOTE,
        downloadFile,
        copyTextToClipboard,
        insertNoCipBanner,
        getAvailablePatients,
        getPendingValidationPatients,
        getPrebiologicoStatus,
        normalizePautaString: normalizePautaString,
        buildImportedPatientCandidate: buildImportedPatientCandidate,
        isPharmacyAct: isPharmacyAct,
        isValidationRequest: isValidationRequest,
        shouldAppearInValidationInbox: shouldAppearInValidationInbox,
        /* Enfermería / Inicio Biológico WO8.1c.3 */
        isEnfermeriaInicioBiologicoWorkbook: isEnfermeriaInicioBiologicoWorkbook,

        /* Enfermería v6 multisheet WO-FH-ENFERMERIA-V6-N1 */
        isEnfermeriaV6Workbook: isEnfermeriaV6Workbook,
        resolveEnfermeriaV6ClinicalSheets: resolveEnfermeriaV6ClinicalSheets,
        getEnfermeriaV6ClinicalSheetNames: getEnfermeriaV6ClinicalSheetNames,
        findEnfermeriaV6HeaderRow: findEnfermeriaV6HeaderRow,
        buildEnfermeriaV6HeaderMap: buildEnfermeriaV6HeaderMap,
        missingEnfermeriaV6RequiredHeaders: missingEnfermeriaV6RequiredHeaders,
        normalizeEnfermeriaV6Row: normalizeEnfermeriaV6Row,
        parseEnfermeriaV6Sheet: parseEnfermeriaV6Sheet,
        collectEnfermeriaV6Candidates: collectEnfermeriaV6Candidates,
        /* Reconciliación por solicitud_id issue #367 (N3) */
        reconcileEnfermeriaSolicitud: reconcileEnfermeriaSolicitud,
        reconcileEnfermeriaSolicitudes: reconcileEnfermeriaSolicitudes,
        collectFHValidationActsBySolicitudId: collectFHValidationActsBySolicitudId,
        isFHValidationActCandidate: isFHValidationActCandidate,
        /* N4: allowlist exacta de actos de Validación FH (contrato §6.1) */
        fhValidationActTypes: fhValidationActTypes,
        /* N4: resolución de solicitud Enfermería por identidad exacta */
        findAvailablePatientBySolicitudId: findAvailablePatientBySolicitudId,
        isEnfermeriaImportCandidate: isEnfermeriaImportCandidate,
        findEnfermeriaHeaderRow: findEnfermeriaHeaderRow,
        normalizeEnfermeriaInicioBiologicoRow: normalizeEnfermeriaInicioBiologicoRow,
        parseEnfermeriaInicioBiologicoSheet: parseEnfermeriaInicioBiologicoSheet,
        buildEnfermeriaHeaderMap: buildEnfermeriaHeaderMap,
        shouldEnfermeriaRowAppearInValidationInbox: shouldEnfermeriaRowAppearInValidationInbox,
        /* Visibilidad Enfermería WO8.1c.5 */
        normalizeEnfermeriaFieldValue: normalizeEnfermeriaFieldValue,
        getEnfermeriaFieldStatus: getEnfermeriaFieldStatus,
        detalleEnfermeria11: detalleEnfermeria11,
        getEnfermeriaBadges: getEnfermeriaBadges,
        slugifyService: slugifyService,
        classifyEnfermeriaState: classifyEnfermeriaState,
        getEnfermeriaVisiblePatients: getEnfermeriaVisiblePatients,
        isEnfermeriaPatient: isEnfermeriaPatient,
        resolvePatientContextSwitch: resolvePatientContextSwitch,
        findPatientByCip: function (cip) {
            return findAvailablePatientByCip(cip);
        }
    };

    /* #1054/#1063: la tabla de la página de profesionales se rellena con la
       lista central (no con filas fijas en el HTML). Solo actúa si la página
       trae el tbody; solo con createElement y textContent. */
    (function rellenarTablaProfesionales() {
        const tbody = document.getElementById('tbodyProfesionales');
        if (!tbody) return;
        clearChildren(tbody);
        profesionales.forEach(function (profesional) {
            const fila = document.createElement('tr');
            [profesional.id, profesional.nombre, profesional.rol, profesional.especialidad || '—'].forEach(function (valor) {
                const celda = document.createElement('td');
                celda.textContent = valor;
                fila.appendChild(celda);
            });
            const celdaEstado = document.createElement('td');
            const etiqueta = document.createElement('span');
            etiqueta.className = 'nx-etiqueta nx-etiqueta--ok';
            etiqueta.textContent = profesional.estado;
            celdaEstado.appendChild(etiqueta);
            fila.appendChild(celdaEstado);
            tbody.appendChild(fila);
        });
    })();
})();
