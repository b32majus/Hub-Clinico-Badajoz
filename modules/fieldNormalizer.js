// Módulo Field Normalizer - Normalización canónica de campos

const FIELD_ALIASES = {
    idPaciente: ['CIP', 'ID_Paciente', 'idPaciente', 'ID', 'id', 'Id', 'NHC', 'NHC_Paciente', 'NHS'],
    nombrePaciente: ['Nombre_Paciente', 'nombrePaciente', 'Nombre', 'nombre'],
    sexoPaciente: ['Sexo', 'sexoPaciente', 'sexo'],
    fechaNacimiento: ['Fecha_Nacimiento', 'fechaNacimiento'],
    fechaVisita: ['Fecha_Visita', 'fechaVisita'],
    tipoVisita: ['Tipo_Visita', 'tipoVisita'],
    diagnosticoPrimario: ['Diagnostico_Principal', 'Diagnostico_Primario', 'diagnosticoPrimario', 'pathology'],
    diagnosticoSecundario: ['Diagnostico_Secundario', 'diagnosticoSecundario'],
    tratamientoActual: ['Tratamiento_Actual', 'tratamientoActual', 'Biologico', 'FAME', 'Sistemico', 'Sistémico', 'biologicoSelect', 'fameSelect', 'sistemicoSelect'],
    fechaInicioTratamiento: ['Fecha_Inicio_Tratamiento', 'fechaInicioTratamiento'],
    hlaB27: ['HLA_B27', 'hlaB27'],
    ana: ['ANA', 'ana'],
    fr: ['FR', 'fr'],
    apcc: ['APCC', 'aPCC', 'apcc'],
    peso: ['Peso', 'peso'],
    talla: ['Talla', 'talla'],
    imc: ['IMC', 'imc'],
    pcr: ['PCR', 'pcr', 'pcrResult'],
    pcrUnidad: ['PCR_Unidad', 'pcrUnidad', 'pcrUnit'],
    vsg: ['VSG', 'vsg', 'vsgResult'],
    evaGlobal: ['EVA_Global', 'evaGlobal'],
    evaDolor: ['EVA_Dolor', 'evaDolor'],
    basdaiResult: ['BASDAI_Result', 'basdaiResult', 'BASDAI', 'basdai'],
    basfiResult: ['BASFI_Result', 'basfiResult', 'BASFI', 'basfi'],
    asdasCrpResult: ['ASDAS_CRP_Result', 'asdasCrpResult', 'ASDAS_CRP', 'ASDAS', 'asdasCrp'],
    haqResult: ['HAQ_Total', 'haqResult', 'HAQ', 'haq', 'haqTotal'],
    das28CrpResult: ['DAS28_CRP_Result', 'DAS28_CRP', 'das28CrpResult', 'das28Crp'],
    das28EsrResult: ['DAS28_ESR_Result', 'DAS28_ESR', 'das28EsrResult', 'das28Esr'],
    cdaiResult: ['CDAI_Result', 'CDAI', 'cdaiResult', 'cdai'],
    sdaiResult: ['SDAI_Result', 'SDAI', 'sdaiResult', 'sdai'],
    rapid3Result: ['RAPID3_Score', 'RAPID3', 'rapid3Result', 'rapid3Total', 'rapid3', 'RAPID3_Total'],
    motivoCambio: ['motivoCambio', 'Motivo_Cambio', 'Cambio_Motivo'],
    comentariosAdicionales: ['comentariosAdicionales', 'Comentarios_Adicionales'],
    // ── Aliases v2 multipatología ─────────────────────────────────────
    sledai2kResult: ['SLEDAI_2K_Result', 'sledai2kResult', 'SLEDAI_2K', 'SLEDAI_Result', 'sledaiResult', 'SLEDAI'],
    sliccSdi: ['SLICC_ACR_SDI', 'sliccSdi', 'SLICC_SDI', 'SLICC', 'sliccAcrSdi'],
    dosisPrednisona: ['Dosis_Prednisona_Mg_Dia', 'dosisPrednisona', 'Dosis_Prednisona', 'Prednisona'],
    esspriResult: ['ESSPRI_Result', 'esspriResult', 'ESSPRI'],
    essdaiResult: ['ESSDAI_Result', 'essdaiResult', 'ESSDAI'],
    evaSequedadOral: ['EVA_Sequedad_Oral', 'evaSequedadOral'],
    evaSequedadOcular: ['EVA_Sequedad_Ocular', 'evaSequedadOcular'],
    evaFatigaSjogren: ['EVA_Fatiga_Sjogren', 'evaFatigaSjogren'],
    evaDolorSjogren: ['EVA_Dolor_Sjogren', 'evaDolorSjogren'],
    evaGlobalSjogren: ['EVA_Global_Sjogren', 'evaGlobalSjogren'],
    dapsaResult: ['DAPSA_Result', 'dapsaResult', 'DAPSA'],
    dapsaNAD68: ['DAPSA_NAD68', 'dapsaNAD68'],
    dapsaNAT66: ['DAPSA_NAT66', 'dapsaNAT66'],
    dapsaEvaDolorPaciente: ['DAPSA_EVA_Dolor_Paciente', 'dapsaEvaDolorPaciente'],
    dapsaEvaGlobalPaciente: ['DAPSA_EVA_Global_Paciente', 'dapsaEvaGlobalPaciente'],
    dapsaPCR: ['DAPSA_PCR', 'dapsaPCR'],
    pasiResult: ['PASI_Result', 'pasiResult', 'PASI'],
    leiResult: ['LEI_Score', 'leiScore', 'LEI'],
    bsaResult: ['BSA_Result', 'bsaResult', 'BSA']
};

function getCanonicalField(record, fieldName, fallback = null) {
    if (!record || typeof record !== 'object') return fallback;
    const aliases = FIELD_ALIASES[fieldName] || [fieldName];
    for (const key of aliases) {
        if (record[key] !== undefined && record[key] !== null && record[key] !== '') {
            return record[key];
        }
    }
    return fallback;
}

function normalizePathology(value) {
    const normalized = (value || '').toString().trim().toLowerCase();
    if (!normalized) return '';
    if (normalized === 'espa' || normalized === 'espa axial') return 'espa';
    if (normalized === 'aps' || normalized === 'apsoriatica' || normalized === 'artritis psoriasica') return 'aps';
    if (normalized === 'ar' || normalized === 'artritis reumatoide') return 'ar';
    if (normalized === 'les' || normalized === 'lupus' || normalized === 'lupus eritematoso sistemico' || normalized === 'lupus eritematoso sistémico' || normalized === 'lupus eritematoso sistémico (les)') return 'les';
    if (normalized === 'sjogren' || normalized === 'sjögren' || normalized === 'sindrome de sjogren' || normalized === 'síndrome de sjögren' || normalized === 'síndrome de sjogren' || normalized === 'ss') return 'sjogren';
    return normalized;
}

function evaSjogren(record, metric) {
    const raw = getCanonicalField(record, metric + 'Sjogren', '');
    if (typeof raw !== 'number' && (typeof raw !== 'string' || !/^\d+(?:[.,]\d+)?$/.test(raw.trim()))) return null;
    const value = numeroEstricto(raw);
    return value !== null && value >= 0 && value <= 10 ? value : null;
}

function numeroEstricto(value) {
    if (value === undefined || value === null || String(value).trim() === '') return null;
    const parsed = Number(typeof value === 'string' ? value.trim().replace(',', '.') : value);
    return Number.isFinite(parsed) ? parsed : null;
}

// #1160: PCR de un registro en mg/L. La unidad nunca se deduce por la magnitud:
// sin unidad (o desconocida) devuelve null y quien la muestra lo dice.
function pcrEnMgL(record) {
    const valor = numeroEstricto(getCanonicalField(record, 'pcr', ''));
    if (valor === null || valor < 0) return null;
    const unidad = String(getCanonicalField(record, 'pcrUnidad', '')).trim().toLowerCase();
    if (unidad === 'mg/l') return valor;
    if (unidad === 'mg/dl') return Number((valor * 10).toFixed(4));
    return null;
}

// REU-05. Las columnas conservan su origen. Sin identificador de muestra
// no se combinan dos resultados ni se deduce una unidad de la otra entrada.
function medidasSistemicas(datos, patologia) {
    const sj = patologia === 'sjogren';
    const sufijo = sj ? 'Sjogren' : 'Les';
    const fuente = sj ? 'Sjögren' : 'LES';
    const salida = { analitica: [], inmuno: [], pro: [] };
    function leer(...claves) {
        for (const clave of claves) {
            const valor = String(datos?.[clave] ?? '').trim().replace(/[\r\n\t]+/g, ' ');
            if (valor && !/^(?:ND|NA|N\/A|---|no[- ]analizado)$/i.test(valor)) return valor;
        }
        return '';
    }
    function par(grupo, etiqueta, clave, columna, unidad = '') {
        const general = leer(clave, columna, clave + 'Value');
        const especifica = leer(clave + sufijo, columna + '_' + (sj ? 'Sjogren' : 'LES'));
        if (!general && !especifica) return;
        const esPcr = clave === 'pcr';
        const unidadGeneral = esPcr ? leer('pcrUnit', 'PCR_Unidad', 'pcrUnidad') : unidad;
        const partes = [];
        if (general) partes.push(etiqueta + ' general ' + general + (unidadGeneral ? ' ' + unidadGeneral : esPcr ? ' (unidad no indicada)' : ''));
        if (especifica) partes.push(etiqueta + ' ' + fuente + ' ' + especifica + (unidad ? ' ' + unidad : ''));
        if (general && especifica) {
            const a = esPcr ? pcrEnMgL({ pcr: general, pcrUnit: unidadGeneral }) : numeroEstricto(general);
            const b = numeroEstricto(especifica);
            if (grupo === 'inmuno') {
                const titulo = etiqueta === 'ANA' && general.toLowerCase() === 'positivo' &&
                    /^(?:1[/:][1-9]\d*|(?:1[/:][1-9]\d* · )?(?:Homogéneo|Moteado|Nucleolar|Centromérico|Mixto|Otro))$/i.test(especifica);
                if (!titulo && general.toLowerCase() !== especifica.toLowerCase()) partes.push('Revisar ' + etiqueta + ' (estado y detalle)');
            } else if (a === null || b === null || a !== b) {
                partes.push('Revisar ' + etiqueta + (a === null || b === null ? ' (sin comparación)' : ' (valores distintos)'));
            }
        }
        salida[grupo].push(...partes);
    }
    par('analitica', 'PCR', 'pcr', 'PCR', 'mg/L');
    par('analitica', 'VSG', 'vsg', 'VSG', 'mm/h');
    par('inmuno', 'ANA', 'ana', 'ANA');
    par('inmuno', 'FR', 'fr', 'FR');
    for (const nombre of ['Dolor', 'Fatiga', 'Global']) {
        par('pro', 'EVA ' + nombre.toLowerCase(), 'eva' + nombre, 'EVA_' + nombre);
    }
    if (sj) {
        for (const nombre of ['Fatiga', 'Dolor']) {
            const valor = leer('esspri' + nombre, 'ESSPRI_' + nombre);
            if (valor && leer('eva' + nombre, 'EVA_' + nombre, 'eva' + nombre + sufijo, 'EVA_' + nombre + '_Sjogren')) salida.pro.push('ESSPRI ' + nombre.toLowerCase() + ' ' + valor);
        }
    }
    return salida;
}

// #1160: CDAI y SDAI se exportaban como «16.0 - Actividad Moderada (10-22)».
// De ese formato exacto se toma el número; lo demás se devuelve tal cual.
function indiceSinCategoria(value) {
    const match = typeof value === 'string' ? /^\s*(\d+(?:[.,]\d+)?)\s+-\s+\D/.exec(value) : null;
    return match ? match[1].replace(',', '.') : value;
}

// Estadísticas: los nombres de columna proceden del contrato de cada índice.
// Una celda vacía no sustituye a otra válida y un cero nunca activa un reemplazo.
function cohortScore(record, field) {
    const aliases = FIELD_ALIASES[field] || [];
    for (const alias of aliases) {
        const raw = record?.[alias];
        const value = field === 'cdaiResult' || field === 'sdaiResult' ? indiceSinCategoria(raw) : raw;
        if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d+(?:[.,]\d+)?$/.test(value.trim()))) continue;
        const score = numeroEstricto(value);
        if (score !== null && score >= 0) {
            if (HubTools.scores?.revisarIndiceRegistrado?.(record, field, score).valor === '') return null;
            return score;
        }
    }
    return null;
}

// #1160: último valor registrado de un biomarcador en las visitas (cualquier
// orden) y la fecha desde la que consta: la visita más antigua de la racha con
// ese mismo valor. ND/NA/no analizado no es un resultado. Sin dato → null.
function ultimoBiomarcador(visits, fieldName) {
    const sinDato = ['', 'nd', 'na', 'n/a', '---', 'no-analizado', 'no analizado'];
    const lista = (Array.isArray(visits) ? visits : []).filter(Boolean).map((visit) => ({
        fecha: getCanonicalField(visit, 'fechaVisita', ''),
        valor: String(getCanonicalField(visit, fieldName, '')).trim(),
        tipo: getCanonicalField(visit, 'tipoVisita', ''),
        profesional: String(visit.Profesional ?? '').trim()
    })).filter((item) => !sinDato.includes(item.valor.toLowerCase()));
    if (typeof parseVisitDate === 'function' && typeof compareVisitDates === 'function') {
        lista.sort((a, b) => compareVisitDates(parseVisitDate(a.fecha), parseVisitDate(b.fecha), 'desc'));
    }
    if (!lista.length) return null;
    // Una visita con fecha ilegible no aporta «desde cuándo».
    const legible = (fecha) => typeof parseVisitDate !== 'function' || !Number.isNaN(parseVisitDate(fecha).getTime());
    let desde = '';
    for (const item of lista) {
        if (item.valor.toLowerCase() !== lista[0].valor.toLowerCase()) break;
        if (item.fecha && legible(item.fecha)) desde = item.fecha;
    }
    // «Desde» y la visita que contiene la última determinación son datos distintos.
    // Una discrepancia el mismo día no se resuelve por la posición en el libro.
    const ultimo = lista[0];
    const fecha = legible(ultimo.fecha) ? ultimo.fecha : '';
    const dia = v => typeof parseVisitDate === 'function' ? parseVisitDate(v).toDateString() : v;
    const discordante = lista.find(item => item.valor.toLowerCase() !== ultimo.valor.toLowerCase());
    const empate = !!discordante && dia(ultimo.fecha) === dia(discordante.fecha);
    return { ...ultimo, fecha, desde, empate, discordante };
}

function getPatientCIP(record) {
    if (!record) return '';
    return (
        record.CIP ||
        record.ID_Paciente ||
        record.idPaciente ||
        record.NHC ||
        record.NHC_Paciente ||
        record.NHS ||
        ''
    ).toString().trim();
}

function normalizeRecord(record, extra) {
    const normalized = {
        ...record,
        cip: getPatientCIP(record),
        idPaciente: getCanonicalField(record, 'idPaciente', ''),
        nombrePaciente: getCanonicalField(record, 'nombrePaciente', ''),
        sexoPaciente: getCanonicalField(record, 'sexoPaciente', ''),
        fechaNacimiento: getCanonicalField(record, 'fechaNacimiento', ''),
        fechaVisita: getCanonicalField(record, 'fechaVisita', ''),
        tipoVisita: getCanonicalField(record, 'tipoVisita', ''),
        diagnosticoPrimario: normalizePathology(getCanonicalField(record, 'diagnosticoPrimario', '')),
        diagnosticoSecundario: getCanonicalField(record, 'diagnosticoSecundario', ''),
        tratamientoActual: getCanonicalField(record, 'tratamientoActual', ''),
        fechaInicioTratamiento: getCanonicalField(record, 'fechaInicioTratamiento', ''),
        hlaB27: getCanonicalField(record, 'hlaB27', ''),
        ana: getCanonicalField(record, 'ana', ''),
        fr: getCanonicalField(record, 'fr', ''),
        apcc: getCanonicalField(record, 'apcc', ''),
        peso: getCanonicalField(record, 'peso', ''),
        talla: getCanonicalField(record, 'talla', ''),
        imc: getCanonicalField(record, 'imc', ''),
        pcr: getCanonicalField(record, 'pcr', ''),
        pcrUnidad: getCanonicalField(record, 'pcrUnidad', ''),
        vsg: getCanonicalField(record, 'vsg', ''),
        evaGlobal: getCanonicalField(record, 'evaGlobal', ''),
        evaDolor: getCanonicalField(record, 'evaDolor', ''),
        basdaiResult: getCanonicalField(record, 'basdaiResult', ''),
        basfiResult: getCanonicalField(record, 'basfiResult', ''),
        asdasCrpResult: getCanonicalField(record, 'asdasCrpResult', ''),
        haqResult: getCanonicalField(record, 'haqResult', ''),
        das28CrpResult: getCanonicalField(record, 'das28CrpResult', ''),
        das28EsrResult: getCanonicalField(record, 'das28EsrResult', ''),
        cdaiResult: indiceSinCategoria(getCanonicalField(record, 'cdaiResult', '')),
        sdaiResult: indiceSinCategoria(getCanonicalField(record, 'sdaiResult', '')),
        rapid3Result: getCanonicalField(record, 'rapid3Result', ''),
        motivoCambio: getCanonicalField(record, 'motivoCambio', ''),
        comentariosAdicionales: getCanonicalField(record, 'comentariosAdicionales', ''),
        // ── Campos v2 multipatología ──────────────────────────────
        sledai2kResult: getCanonicalField(record, 'sledai2kResult', ''),
        sliccSdi: getCanonicalField(record, 'sliccSdi', ''),
        dosisPrednisona: getCanonicalField(record, 'dosisPrednisona', ''),
        esspriResult: getCanonicalField(record, 'esspriResult', ''),
        essdaiResult: getCanonicalField(record, 'essdaiResult', ''),
        evaSequedadOral: getCanonicalField(record, 'evaSequedadOral', ''),
        evaSequedadOcular: getCanonicalField(record, 'evaSequedadOcular', ''),
        evaFatigaSjogren: getCanonicalField(record, 'evaFatigaSjogren', ''),
        evaGlobalSjogren: getCanonicalField(record, 'evaGlobalSjogren', ''),
        evaDolorSjogren: getCanonicalField(record, 'evaDolorSjogren', ''),
        dapsaResult: getCanonicalField(record, 'dapsaResult', ''),
        dapsaNAD68: getCanonicalField(record, 'dapsaNAD68', ''),
        dapsaNAT66: getCanonicalField(record, 'dapsaNAT66', ''),
        dapsaEvaDolorPaciente: getCanonicalField(record, 'dapsaEvaDolorPaciente', ''),
        dapsaEvaGlobalPaciente: getCanonicalField(record, 'dapsaEvaGlobalPaciente', ''),
        dapsaPCR: getCanonicalField(record, 'dapsaPCR', ''),
        pasiResult: getCanonicalField(record, 'pasiResult', ''),
        leiResult: getCanonicalField(record, 'leiResult', ''),
        bsaResult: getCanonicalField(record, 'bsaResult', '')
    };
    return { ...normalized, ...(extra || {}) };
}

if (typeof HubTools !== 'undefined') {
    HubTools.normalizer.medidasSistemicas = medidasSistemicas;
    HubTools.normalizer.broteActivo = valor => ['Sí leve', 'Sí moderado', 'Sí grave'].includes(valor);
    HubTools.normalizer.evaSjogren = evaSjogren;
    HubTools.normalizer.FIELD_ALIASES = FIELD_ALIASES;
    HubTools.normalizer.getCanonicalField = getCanonicalField;
    HubTools.normalizer.normalizePathology = normalizePathology;
    HubTools.normalizer.normalizeRecord = normalizeRecord;
    HubTools.normalizer.getPatientCIP = getPatientCIP;
    HubTools.normalizer.pcrEnMgL = pcrEnMgL;
    HubTools.normalizer.indiceSinCategoria = indiceSinCategoria;
    HubTools.normalizer.cohortScore = cohortScore;
    HubTools.normalizer.ultimoBiomarcador = ultimoBiomarcador;
}
