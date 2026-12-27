// Modulo Score Calculators - Para calculos de puntuaciones medicas
// Compatible con el patron clasico HubTools.

// ============================================================
// Contrato explícito de unidades de PCR (SIL-REV-006 / ticket #443)
// - 1 mg/dL == 10 mg/L (conversión determinista en ambos sentidos).
// - Cada calculadora declara su unidad esperada (ASDAS-CRP y DAS28-CRP: mg/L;
//   DAPSA y SDAI: mg/dL).
// - La unidad de origen se recibe explícita junto al valor; nunca se infiere
//   por magnitud. Unidad de origen ausente/desconocida => fallo seguro: sin
//   score silencioso para el componente dependiente de PCR.
// - El valor derivado (convertido) no sobrescribe nunca el dato de origen.
// ============================================================
const PCR_UNIDAD_MG_L = 'mg/L';
const PCR_UNIDAD_MG_DL = 'mg/dL';

function normalizarUnidadPcr(unit) {
    if (unit === undefined || unit === null) return null;
    const raw = String(unit).trim().toLowerCase();
    if (raw === 'mg/l') return PCR_UNIDAD_MG_L;
    if (raw === 'mg/dl') return PCR_UNIDAD_MG_DL;
    return null;
}

/**
 * Resuelve la PCR de origen hacia la unidad esperada por la calculadora.
 * Entrada conceptual: rawValue + rawUnit + unidad esperada + calculatorId.
 * Devuelve { ok:true, value, converted, sourceUnit, expectedUnit, calculatorId }
 * o { ok:false, reason, sourceUnit, expectedUnit, calculatorId }. No muta datos.
 */
function resolverPcrParaCalculadora(rawValue, rawUnit, expectedUnit, calculatorId) {
    const id = calculatorId || null;
    const targetUnit = normalizarUnidadPcr(expectedUnit);
    if (!targetUnit) {
        return { ok: false, reason: 'PCR_UNIDAD_ESPERADA_INVALIDA', sourceUnit: rawUnit ?? null, expectedUnit: expectedUnit ?? null, calculatorId: id };
    }
    const sourceUnit = normalizarUnidadPcr(rawUnit);
    if (!sourceUnit) {
        return { ok: false, reason: 'PCR_UNIDAD_ORIGEN_DESCONOCIDA', sourceUnit: rawUnit ?? null, expectedUnit: targetUnit, calculatorId: id };
    }
    const parsed = parseNumberInRange(rawValue, 0, 500);
    if (!Number.isFinite(parsed)) {
        return { ok: false, reason: 'PCR_VALOR_INVALIDO', sourceUnit, expectedUnit: targetUnit, calculatorId: id };
    }
    if (sourceUnit === targetUnit) {
        return { ok: true, value: parsed, converted: false, sourceUnit, expectedUnit: targetUnit, calculatorId: id };
    }
    const value = sourceUnit === PCR_UNIDAD_MG_DL ? parsed * 10 : parsed / 10;
    return { ok: true, value, converted: true, sourceUnit, expectedUnit: targetUnit, calculatorId: id };
}

function resumenConversionPcr(resolucion) {
    if (!resolucion) return null;
    return {
        calculatorId: resolucion.calculatorId,
        ok: resolucion.ok,
        converted: resolucion.ok ? resolucion.converted : false,
        sourceUnit: resolucion.sourceUnit,
        expectedUnit: resolucion.expectedUnit,
        reason: resolucion.ok ? null : resolucion.reason
    };
}

function parseNumberInRange(value, min, max, options) {
    const config = options || {};
    const fallback = Object.prototype.hasOwnProperty.call(config, 'fallback') ? config.fallback : null;
    const integer = config.integer === true;

    if (value === undefined || value === null || value === '') {
        return fallback;
    }

    const raw = typeof value === 'string' ? value.trim().replace(',', '.') : value;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || (integer && !Number.isInteger(parsed))) {
        return fallback;
    }
    if (min !== undefined && parsed < min) {
        return fallback;
    }
    if (max !== undefined && parsed > max) {
        return fallback;
    }
    return parsed;
}

function formatFixed(value, digits) {
    return Number.isFinite(value) ? value.toFixed(digits) : '';
}

function hasAnyValue(values) {
    return values.some(value => value !== undefined && value !== null && value !== '');
}

function hasAllValues(values) {
    return values.every(value => value !== undefined && value !== null && value !== '');
}

function countPresentValues(values) {
    return values.filter(value => value !== undefined && value !== null && value !== '').length;
}

function calculateMean(values) {
    if (!Array.isArray(values) || values.length === 0) return null;
    const sum = values.reduce((acc, value) => acc + value, 0);
    return sum / values.length;
}

function allFinite(values) {
    return Array.isArray(values) && values.every(Number.isFinite);
}

function calcularBASDAI(datos) {
    const rawValues = [datos?.basdaiP1, datos?.basdaiP2, datos?.basdaiP3, datos?.basdaiP4, datos?.basdaiP5, datos?.basdaiP6];
    if (!hasAllValues(rawValues)) return '';

    const p1 = parseNumberInRange(datos.basdaiP1, 0, 10);
    const p2 = parseNumberInRange(datos.basdaiP2, 0, 10);
    const p3 = parseNumberInRange(datos.basdaiP3, 0, 10);
    const p4 = parseNumberInRange(datos.basdaiP4, 0, 10);
    const p5 = parseNumberInRange(datos.basdaiP5, 0, 10);
    const p6 = parseNumberInRange(datos.basdaiP6, 0, 24);
    if (!allFinite([p1, p2, p3, p4, p5, p6])) return '';

    const p6Scaled = Math.min((p6 / 2) * 10, 10);
    const basdai = calculateMean([p1, p2, p3, p4, (p5 + p6Scaled) / 2]);
    return formatFixed(basdai, 2);
}

function calcularBASFI(datos) {
    const rawValues = [datos?.basfiP1, datos?.basfiP2, datos?.basfiP3, datos?.basfiP4, datos?.basfiP5, datos?.basfiP6, datos?.basfiP7, datos?.basfiP8, datos?.basfiP9, datos?.basfiP10];
    if (!hasAllValues(rawValues)) return '';

    const valores = rawValues.map((_, indice) => parseNumberInRange(datos['basfiP' + (indice + 1)], 0, 10));
    if (!allFinite(valores)) return '';

    return formatFixed(calculateMean(valores), 1);
}

function calcularASDAS(datos) {
    const common = [datos?.asdasDolorEspalda, datos?.asdasDuracionRigidez, datos?.asdasEvaGlobal, datos?.basdaiP3];
    if (!hasAllValues(common)) {
        return { asdasCRP: '', asdasESR: '' };
    }

    const dolorEspalda = parseNumberInRange(datos.asdasDolorEspalda, 0, 10);
    const duracionRigidez = parseNumberInRange(datos.asdasDuracionRigidez, 0, 10);
    const evaGlobal = parseNumberInRange(datos.asdasEvaGlobal, 0, 10);
    const dolorPeriferico = parseNumberInRange(datos.basdaiP3, 0, 10);
    if (!allFinite([dolorEspalda, duracionRigidez, evaGlobal, dolorPeriferico])) {
        return { asdasCRP: '', asdasESR: '' };
    }

    let asdasCRP = '';
    let asdasESR = '';
    let pcrConversion = null;

    if (datos?.asdasPCR !== undefined && datos?.asdasPCR !== null && datos?.asdasPCR !== '') {
        // ASDAS-CRP usa PCR en mg/L (unidad esperada declarada por la calculadora).
        // Unidad de origen ausente/desconocida => fallo seguro, sin score silencioso.
        const resolucion = resolverPcrParaCalculadora(datos.asdasPCR, datos.asdasPCRUnit, PCR_UNIDAD_MG_L, 'ASDAS-CRP');
        pcrConversion = resumenConversionPcr(resolucion);
        if (resolucion.ok) {
            asdasCRP = formatFixed(
                (0.121 * dolorEspalda) + (0.058 * duracionRigidez) + (0.110 * evaGlobal) + (0.073 * dolorPeriferico) + (0.579 * Math.log(Math.max(2, resolucion.value) + 1)),
                2
            );
        }
    }

    if (datos?.asdasVSG !== undefined && datos?.asdasVSG !== null && datos?.asdasVSG !== '') {
        const vsg = parseNumberInRange(datos.asdasVSG, 0, 200);
        if (Number.isFinite(vsg)) {
            asdasESR = formatFixed(
                (0.079 * dolorEspalda) + (0.069 * duracionRigidez) + (0.113 * evaGlobal) + (0.086 * dolorPeriferico) + (0.293 * Math.sqrt(vsg)),
                2
            );
        }
    }

    return { asdasCRP, asdasESR, pcrConversion };
}

function calcularHAQ(datos) {
    const categorias = [];
    for (let i = 1; i <= 8; i++) {
        categorias.push(datos?.[`haqCategoria${i}`]);
    }
    if (countPresentValues(categorias) < 6) return '';

    let suma = 0;
    let contestadas = 0;
    for (let i = 1; i <= 8; i++) {
        let score = parseNumberInRange(datos[`haqCategoria${i}`], 0, 3, { fallback: null, integer: true });
        if (!Number.isFinite(score)) continue;
        const usaAyuda = Boolean(datos[`haqAyuda${i}`]);
        if (usaAyuda && score <= 1) {
            score = 2;
        }
        suma += score;
        contestadas += 1;
    }

    return contestadas >= 6 ? suma / contestadas : '';
}

function calcularLEI(datos) {
    if (datos?.leiPuntos === undefined || datos?.leiPuntos === null || datos?.leiPuntos === '') return '';
    return parseNumberInRange(datos.leiPuntos, 0, 6, { integer: true });
}

function calcularRAPID3(datos) {
    const rawValues = [datos?.fnRaw, datos?.evaDolor, datos?.evaGlobal];
    if (!hasAllValues(rawValues)) {
        return { fnRaw: '', funcion: '', dolor: '', global: '', total: '', categoria: 'Incompleto' };
    }

    const MDHAQ_CONVERSION = [0, 0.3, 0.7, 1.0, 1.3, 1.7, 2.0, 2.3, 2.7, 3.0, 3.3, 3.7, 4.0, 4.3, 4.7, 5.0, 5.3, 5.7, 6.0, 6.3, 6.7, 7.0, 7.3, 7.7, 8.0, 8.3, 8.7, 9.0, 9.3, 9.7, 10.0];
    const fnRaw = parseNumberInRange(datos.fnRaw, 0, 30, { integer: true });
    const dolor = parseNumberInRange(datos.evaDolor, 0, 10);
    const global = parseNumberInRange(datos.evaGlobal, 0, 10);
    if (!allFinite([fnRaw, dolor, global])) {
        return { fnRaw: '', funcion: '', dolor: '', global: '', total: '', categoria: 'Incompleto' };
    }
    const funcion = MDHAQ_CONVERSION[fnRaw] ?? 0;
    const rapid3 = funcion + dolor + global;

    let categoria = 'Casi Remision (<=3)';
    if (rapid3 > 12) categoria = 'Actividad Alta (>12)';
    else if (rapid3 > 6) categoria = 'Actividad Moderada (6.1-12)';
    else if (rapid3 > 3) categoria = 'Actividad Baja (3.1-6)';

    return {
        fnRaw,
        funcion: formatFixed(funcion, 1),
        dolor: formatFixed(dolor, 1),
        global: formatFixed(global, 1),
        total: formatFixed(rapid3, 1),
        categoria
    };
}

function calcularMDA(datos) {
    const nat = parseNumberInRange(datos?.nat, 0, 66, { fallback: null, integer: true });
    const nad = parseNumberInRange(datos?.nad, 0, 68, { fallback: null, integer: true });
    const pasi = parseNumberInRange(datos?.pasiValue, 0, 72, { fallback: null });
    const bsa = parseNumberInRange(datos?.bsaValue, 0, 100, { fallback: null });
    const lei = parseNumberInRange(datos?.lei, 0, 6, { fallback: null, integer: true });
    const evaDolor = parseNumberInRange(datos?.evaDolor, 0, 10, { fallback: null });
    const evaGlobal = parseNumberInRange(datos?.evaGlobal, 0, 10, { fallback: null });
    const haq = parseNumberInRange(datos?.haq, 0, 3, { fallback: null });

    const hasJointCounts = allFinite([nat, nad]);
    const hasSkin = Number.isFinite(pasi) || Number.isFinite(bsa);
    const hasEnthesitis = Number.isFinite(lei);
    const hasPROs = allFinite([evaDolor, evaGlobal]);
    const hasFunction = Number.isFinite(haq);
    const evaluable = hasJointCounts && hasSkin && hasEnthesitis && hasPROs && hasFunction;

    const evaDolorMM = Number.isFinite(evaDolor) ? evaDolor * 10 : null;
    const evaGlobalMM = Number.isFinite(evaGlobal) ? evaGlobal * 10 : null;
    const psoriasisCriterion = hasSkin
        ? [
            Number.isFinite(pasi) ? pasi <= 1 : false,
            Number.isFinite(bsa) ? bsa <= 3 : false
        ].some(Boolean)
        : null;

    // T4 #516: estado resuelto por criterio con independencia de los demás y de
    // que el índice completo sea evaluable. Una fuente ausente queda
    // `pendiente`; nunca se coacciona a 0/falso y nunca se inventa un valor.
    const criterioEstados = [
        { key: 'nat', estado: Number.isFinite(nat) ? (nat <= 1 ? 'cumplido' : 'no_cumplido') : 'pendiente', fuente: 'NAT' },
        { key: 'nad', estado: Number.isFinite(nad) ? (nad <= 1 ? 'cumplido' : 'no_cumplido') : 'pendiente', fuente: 'NAD' },
        // Corrección #516 (sólo estado de presentación, no fórmula): la
        // ausencia de una de las dos fuentes nunca se presenta como negativo.
        // cumplido si alguna fuente PRESENTE satisface; no_cumplido sólo con
        // PASI y BSA presentes y ninguno satisfecho; pendiente en el resto
        // (al menos una fuente ausente, que sigue apareciendo en
        // fuentesPendientes). El booleano psoriasisCriterion/criterios.psoriasis,
        // cumplidos y mdaAlcanzado no cambian: un criterio indeterminado no se
        // acredita en el veredicto agregado (fórmula publicada intacta).
        { key: 'psoriasis', estado: (Number.isFinite(pasi) && pasi <= 1) || (Number.isFinite(bsa) && bsa <= 3)
            ? 'cumplido'
            : (Number.isFinite(pasi) && Number.isFinite(bsa) ? 'no_cumplido' : 'pendiente'), fuente: 'PASI o BSA' },
        { key: 'lei', estado: Number.isFinite(lei) ? (lei <= 1 ? 'cumplido' : 'no_cumplido') : 'pendiente', fuente: 'LEI' },
        { key: 'evaDolor', estado: Number.isFinite(evaDolor) ? (evaDolorMM <= 15 ? 'cumplido' : 'no_cumplido') : 'pendiente', fuente: 'EVA Dolor' },
        { key: 'evaGlobal', estado: Number.isFinite(evaGlobal) ? (evaGlobalMM <= 20 ? 'cumplido' : 'no_cumplido') : 'pendiente', fuente: 'EVA Global' },
        { key: 'haq', estado: Number.isFinite(haq) ? (haq <= 0.5 ? 'cumplido' : 'no_cumplido') : 'pendiente', fuente: 'HAQ' }
    ];
    const fuentesPendientes = criterioEstados
        .filter(criterio => criterio.estado === 'pendiente')
        .map(criterio => criterio.fuente);

    // C2 #519: helpers del veredicto visible de certidumbre autorizado por
    // #517/#519. Regla humana vinculante: con >= 5 criterios resueltos como
    // cumplidos el veredicto visible es 'alcanzado'; con < 5 cumplidos pero
    // >= 5 entre cumplidos y pendientes es 'pendiente' (los datos ausentes aún
    // podrían cambiar la conclusión); en otro caso 'no_alcanzado'.
    function contarCriteriosEnEstado(estados, estado) {
        return estados.filter(criterio => criterio.estado === estado).length;
    }
    function veredictoVisibleMDA(estados) {
        const cumplidosResueltos = contarCriteriosEnEstado(estados, 'cumplido');
        const pendientes = contarCriteriosEnEstado(estados, 'pendiente');
        if (cumplidosResueltos >= 5) return 'alcanzado';
        if (cumplidosResueltos + pendientes >= 5) return 'pendiente';
        return 'no_alcanzado';
    }
    const cumplidosResueltos = contarCriteriosEnEstado(criterioEstados, 'cumplido');
    const pendientes = contarCriteriosEnEstado(criterioEstados, 'pendiente');
    const veredicto = veredictoVisibleMDA(criterioEstados);

    // Ámbitos NO solapados (C2 #519): `mdaAlcanzado` es la regla clínica
    // publicada aplicada al agregado evaluable (contrato inalterado; en
    // resultados incompletos el contrato agregado sigue `false`), mientras que
    // `cumplidosResueltos`/`pendientes`/`veredicto` son el veredicto visible de
    // certidumbre derivado del estado por criterio. Un único productor: el
    // renderer (formController.recalcularMDA) es proyección pura de estos
    // campos y no reconuenta nada.
    const camposVeredictoVisible = {
        cumplidosResueltos,
        pendientes,
        veredicto
    };

    const valores = {
        nat: Number.isFinite(nat) ? nat : '',
        nad: Number.isFinite(nad) ? nad : '',
        psoriasis: Number.isFinite(pasi) ? `PASI: ${pasi.toFixed(1)}` : (Number.isFinite(bsa) ? `BSA: ${bsa}%` : ''),
        lei: Number.isFinite(lei) ? lei : '',
        evaDolor: evaDolorMM === null ? '' : evaDolorMM.toFixed(0),
        evaGlobal: evaGlobalMM === null ? '' : evaGlobalMM.toFixed(0),
        haq: Number.isFinite(haq) ? haq.toFixed(2) : ''
    };
    const sinValores = { nat: '', nad: '', psoriasis: '', lei: '', evaDolor: '', evaGlobal: '', haq: '' };

    // #1160: con veredicto definitivo aunque falte una fuente (Primera visita no
    // tiene PASI/BSA), los valores que sí constan acompañan al veredicto (#942).
    const incompleteResult = {
        ...(veredicto === 'pendiente' ? sinValores : valores),
        criterios: [],
        cumplidos: 0,
        mdaAlcanzado: false,
        evaluable: false,
        categoria: 'Incompleto',
        criterioEstados,
        fuentesPendientes,
        ...camposVeredictoVisible
    };
    if (!evaluable) return incompleteResult;

    const criterios = {
        nat: nat <= 1,
        nad: nad <= 1,
        psoriasis: psoriasisCriterion,
        lei: lei <= 1,
        evaDolor: evaDolorMM <= 15,
        evaGlobal: evaGlobalMM <= 20,
        haq: haq <= 0.5
    };
    const criteriosArray = [criterios.nat, criterios.nad, criterios.psoriasis, criterios.lei, criterios.evaDolor, criterios.evaGlobal, criterios.haq];
    const cumplidos = criteriosArray.filter(Boolean).length;
    const mdaAlcanzado = cumplidos >= 5;

    return {
        ...valores,
        criterios: criteriosArray,
        cumplidos,
        mdaAlcanzado,
        evaluable: true,
        categoria: mdaAlcanzado ? 'MDA alcanzado' : 'MDA no alcanzado',
        criterioEstados,
        fuentesPendientes,
        ...camposVeredictoVisible
    };
}

function calcularDAPSA(datos) {
    const rawValues = [
        datos?.dapsaNAD68,
        datos?.dapsaNAT66,
        datos?.dapsaEvaDolorPaciente,
        datos?.dapsaEvaGlobalPaciente,
        datos?.dapsaPCR
    ];
    if (!hasAllValues(rawValues)) {
        return { total: '', categoria: 'Incompleto' };
    }

    const nad68 = parseNumberInRange(datos.dapsaNAD68, 0, 68, { integer: true });
    const nat66 = parseNumberInRange(datos.dapsaNAT66, 0, 66, { integer: true });
    const evaDolor = parseNumberInRange(datos.dapsaEvaDolorPaciente, 0, 10);
    const evaGlobal = parseNumberInRange(datos.dapsaEvaGlobalPaciente, 0, 10);
    const pcrBruto = parseNumberInRange(datos.dapsaPCR, 0, 500);
    if (!allFinite([nad68, nat66, evaDolor, evaGlobal, pcrBruto])) {
        return { total: '', categoria: 'Incompleto', pcrConversion: null };
    }

    // DAPSA usa PCR en mg/dL (unidad esperada declarada). La conversión desde la
    // unidad de origen es explícita y trazable; el dato fuente no se sobrescribe.
    const resolucion = resolverPcrParaCalculadora(datos.dapsaPCR, datos.dapsaPCRUnit, PCR_UNIDAD_MG_DL, 'DAPSA');
    const pcrConversion = resumenConversionPcr(resolucion);
    if (!resolucion.ok) {
        return { total: '', categoria: 'Incompleto', pcrConversion };
    }
    const pcrMgDl = resolucion.value;
    const dapsa = nad68 + nat66 + evaDolor + evaGlobal + pcrMgDl;

    let categoria = 'Remision (<=4)';
    if (dapsa > 28) categoria = 'Actividad Alta (>28)';
    else if (dapsa > 14) categoria = 'Actividad Moderada (14.1-28)';
    else if (dapsa > 4) categoria = 'Actividad Baja (4.1-14)';

    return {
        total: formatFixed(dapsa, 1),
        categoria,
        nad68,
        nat66,
        evaDolor: formatFixed(evaDolor, 1),
        evaGlobal: formatFixed(evaGlobal, 1),
        pcr: formatFixed(pcrBruto, 1),
        pcrSourceUnit: resolucion.sourceUnit,
        pcrMgDl: formatFixed(pcrMgDl, 2),
        pcrConversion
    };
}

function calcularDAS28(datos) {
    const core = [datos?.nad28, datos?.nat28, datos?.evaGlobal];
    if (!hasAllValues(core)) {
        return { das28CRP: '', das28ESR: '' };
    }

    const nad28 = parseNumberInRange(datos.nad28, 0, 28, { integer: true });
    const nat28 = parseNumberInRange(datos.nat28, 0, 28, { integer: true });
    let eva = parseNumberInRange(datos.evaGlobal, 0, 100);
    if (!allFinite([nad28, nat28, eva])) {
        return { das28CRP: '', das28ESR: '' };
    }
    if (eva > 0 && eva <= 10) eva = eva * 10;

    let das28CRP = '';
    let das28ESR = '';
    let pcrConversion = null;

    if (datos?.pcr !== undefined && datos?.pcr !== null && datos?.pcr !== '') {
        // DAS28-CRP usa PCR en mg/L (unidad esperada declarada por la calculadora).
        // Unidad de origen ausente/desconocida => fallo seguro solo del componente
        // PCR; DAS28-ESR (VSG) no se ve afectado.
        const resolucion = resolverPcrParaCalculadora(datos.pcr, datos.pcrUnit, PCR_UNIDAD_MG_L, 'DAS28-CRP');
        pcrConversion = resumenConversionPcr(resolucion);
        if (resolucion.ok) {
            das28CRP = formatFixed(
                (0.56 * Math.sqrt(nad28)) + (0.28 * Math.sqrt(nat28)) + (0.36 * Math.log(resolucion.value + 1)) + (0.014 * eva) + 0.96,
                2
            );
        }
    }

    if (datos?.vsg !== undefined && datos?.vsg !== null && datos?.vsg !== '') {
        const vsg = parseNumberInRange(datos.vsg, 0, 200);
        if (Number.isFinite(vsg)) {
            das28ESR = formatFixed(
                (0.56 * Math.sqrt(nad28)) + (0.28 * Math.sqrt(nat28)) + (0.70 * Math.log(Math.max(vsg, 1))) + (0.014 * eva),
                2
            );
        }
    }

    return { das28CRP, das28ESR, pcrConversion };
}

function calcularCDAI(datos) {
    const rawValues = [datos?.nad28, datos?.nat28, datos?.evaPaciente, datos?.evaMedico];
    if (!hasAllValues(rawValues)) {
        return { total: '', categoria: 'Incompleto' };
    }

    const nad28 = parseNumberInRange(datos.nad28, 0, 28, { integer: true });
    const nat28 = parseNumberInRange(datos.nat28, 0, 28, { integer: true });
    const evaPaciente = parseNumberInRange(datos.evaPaciente, 0, 10);
    const evaMedico = parseNumberInRange(datos.evaMedico, 0, 10);
    if (!allFinite([nad28, nat28, evaPaciente, evaMedico])) {
        return { total: '', categoria: 'Incompleto' };
    }
    const cdai = nad28 + nat28 + evaPaciente + evaMedico;

    let categoria = 'Remision (<=2.8)';
    if (cdai > 22) categoria = 'Actividad Alta (>22)';
    else if (cdai > 10) categoria = 'Actividad Moderada (10-22)';
    else if (cdai > 2.8) categoria = 'Actividad Baja (2.8-10)';

    return { total: formatFixed(cdai, 1), categoria };
}

function calcularSDAI(datos) {
    const rawValues = [datos?.nad28, datos?.nat28, datos?.evaPaciente, datos?.evaMedico, datos?.pcr];
    if (!hasAllValues(rawValues)) {
        return { total: '', categoria: 'Incompleto' };
    }

    const nad28 = parseNumberInRange(datos.nad28, 0, 28, { integer: true });
    const nat28 = parseNumberInRange(datos.nat28, 0, 28, { integer: true });
    const evaPaciente = parseNumberInRange(datos.evaPaciente, 0, 10);
    const evaMedico = parseNumberInRange(datos.evaMedico, 0, 10);
    const pcrBruto = parseNumberInRange(datos.pcr, 0, 500);
    if (!allFinite([nad28, nat28, evaPaciente, evaMedico, pcrBruto])) {
        return { total: '', categoria: 'Incompleto', pcrConversion: null };
    }
    // SDAI usa PCR en mg/dL (unidad esperada declarada). La conversión desde la
    // unidad de origen es explícita y trazable; el dato fuente no se sobrescribe.
    const resolucion = resolverPcrParaCalculadora(datos.pcr, datos.pcrUnit, PCR_UNIDAD_MG_DL, 'SDAI');
    const pcrConversion = resumenConversionPcr(resolucion);
    if (!resolucion.ok) {
        return { total: '', categoria: 'Incompleto', pcrConversion };
    }
    const pcrMgDl = resolucion.value;
    const sdai = nad28 + nat28 + evaPaciente + evaMedico + pcrMgDl;

    let categoria = 'Remision (<=3.3)';
    if (sdai > 26) categoria = 'Actividad Alta (>26)';
    else if (sdai > 11) categoria = 'Actividad Moderada (11-26)';
    else if (sdai > 3.3) categoria = 'Actividad Baja (3.3-11)';

    return {
        total: formatFixed(sdai, 1),
        categoria,
        pcr: formatFixed(pcrBruto, 1),
        pcrSourceUnit: resolucion.sourceUnit,
        pcrMgDl: formatFixed(pcrMgDl, 2),
        pcrConversion
    };
}

function categorizeScore(valor, scoreType) {
    if (!Number.isFinite(valor)) {
        return { categoria: 'unknown', color: 'var(--nx-color-texto-suave)', label: 'N/A', backgroundColor: 'var(--nx-color-superficie-suave)' };
    }

    const normalizedScoreType = String(scoreType || '').toLowerCase().replace(/[-_\s]/g, '');
    // N22. Mostrar la cifra sin adjudicar categoría ni color de actividad.
    if (['basdai', 'haq', 'haqdi'].includes(normalizedScoreType)) {
        return { categoria: 'unknown', label: '', color: '', backgroundColor: '' };
    }
    const cutoffKeyMap = {
        sledai2k: 'sledai2k',
        essdai: 'essdai',
        esspri: 'esspri',
        dapsa: 'dapsa',
        pasi: 'pasi',
        bsa: 'bsa'
    };
    const cutoffKey = HubTools?.dashboard?.activityCutoffs?.[scoreType] ? scoreType : (cutoffKeyMap[normalizedScoreType] || scoreType);
    const cutoffs = HubTools?.dashboard?.activityCutoffs?.[cutoffKey];
    if (!cutoffs) return { categoria: 'unknown', color: 'var(--nx-color-texto-suave)', label: 'N/A', backgroundColor: 'var(--nx-color-superficie-suave)' };

    let categoria, color, label;
    switch (cutoffKey) {
        case 'asdas':
        case 'das28': {
            const level = cutoffs.bands.level(valor);
            if (level === null) return { categoria: 'unknown', label: '', color: '', backgroundColor: '' };
            categoria = ['remission', 'low', 'moderate', 'high'][level];
            label = cutoffs.bands.labels[level];
            color = ['var(--nx-color-ok)', 'var(--nx-color-ok)', 'var(--nx-color-aviso)', 'var(--nx-color-error)'][level];
            break;
        }
        case 'cdai':
        case 'sdai':
        case 'rapid3':
        case 'dapsa':
        case 'sledai2k':
        case 'esspri':
            if (valor <= cutoffs.remission) {
                categoria = 'remission'; color = 'var(--nx-color-ok)'; label = 'Remisión';
            } else if (valor <= cutoffs.lowActivity) {
                categoria = 'low'; color = 'var(--nx-color-ok)'; label = 'Baja Actividad';
            } else if (valor <= cutoffs.moderate) {
                categoria = 'moderate'; color = 'var(--nx-color-aviso)'; label = 'Actividad Moderada';
            } else {
                categoria = 'high'; color = 'var(--nx-color-error)'; label = 'Actividad Alta';
            }
            break;
        case 'essdai':
            if (valor < cutoffs.remission) {
                categoria = 'low'; color = 'var(--nx-color-ok)'; label = 'Baja Actividad';
            } else if (valor < cutoffs.moderate) {
                categoria = 'moderate'; color = 'var(--nx-color-aviso)'; label = 'Actividad Moderada';
            } else {
                categoria = 'high'; color = 'var(--nx-color-error)'; label = 'Actividad Alta';
            }
            break;
        case 'pasi':
        case 'bsa':
            if (valor < cutoffs.remission) {
                categoria = 'remission'; color = 'var(--nx-color-ok)'; label = 'Remisión';
            } else if (cutoffs.lowActivity !== undefined && valor < cutoffs.lowActivity) {
                categoria = 'low'; color = 'var(--nx-color-ok)'; label = 'Baja Actividad';
            } else if (valor < cutoffs.moderate) {
                categoria = 'moderate'; color = 'var(--nx-color-aviso)'; label = 'Actividad Moderada';
            } else {
                categoria = 'high'; color = 'var(--nx-color-error)'; label = 'Actividad Alta';
            }
            break;
        case 'basfi':
            if (valor < cutoffs.good) {
                categoria = 'good'; color = 'var(--nx-color-ok)'; label = 'Buena funcionalidad';
            } else if (valor <= cutoffs.moderate) {
                categoria = 'moderate'; color = 'var(--nx-color-aviso)'; label = 'Funcionalidad moderada';
            } else {
                categoria = 'poor'; color = 'var(--nx-color-error)'; label = 'Funcionalidad limitada';
            }
            break;
        case 'lei':
            if (valor <= 1) {
                categoria = 'remission'; color = 'var(--nx-color-ok)'; label = 'Sin Entesitis';
            } else if (valor <= 3) {
                categoria = 'mild'; color = 'var(--nx-color-ok)'; label = 'Leve';
            } else if (valor <= 5) {
                categoria = 'moderate'; color = 'var(--nx-color-aviso)'; label = 'Moderado';
            } else {
                categoria = 'high'; color = 'var(--nx-color-error)'; label = 'Alto';
            }
            break;
        case 'evaGlobal':
        case 'evaDolor':
            if (valor < cutoffs.remission) {
                categoria = 'minimal'; color = 'var(--nx-color-ok)'; label = 'Mínimo';
            } else if (valor < cutoffs.mild) {
                categoria = 'mild'; color = 'var(--nx-color-ok)'; label = 'Leve';
            } else if (valor < cutoffs.moderate) {
                categoria = 'moderate'; color = 'var(--nx-color-aviso)'; label = 'Moderado';
            } else {
                categoria = 'severe'; color = 'var(--nx-color-error)'; label = 'Severo';
            }
            break;
        default:
            categoria = 'unknown'; color = 'var(--nx-color-texto-suave)'; label = 'N/A';
    }

    // H-26 (#956 tramo 7): colores de estado por token (DESIGN.md §1); el fondo es el «-fondo» del mismo estado.
    const FONDO_POR_COLOR = {
        'var(--nx-color-ok)': 'var(--nx-color-ok-fondo)',
        'var(--nx-color-aviso)': 'var(--nx-color-aviso-fondo)',
        'var(--nx-color-error)': 'var(--nx-color-error-fondo)'
    };
    return { categoria, color, label, backgroundColor: FONDO_POR_COLOR[color] || 'var(--nx-color-superficie-suave)' };
}

// ============================================================
// SLEDAI-2K (Systemic Lupus Erythematosus Disease Activity Index 2000)
// 24 ítems con pesos 8/4/2/1. Suma ponderada.
// ============================================================
function calcularSLEDAI2K(datos) {
    const items = [
        ['sledaiSeizure', 8],
        ['sledaiPsychosis', 8],
        ['sledaiOrganicBrainSyndrome', 8],
        ['sledaiVisualDisturbance', 8],
        ['sledaiCranialNerveDisorder', 8],
        ['sledaiLupusHeadache', 8],
        ['sledaiCVA', 8],
        ['sledaiVasculitis', 8],
        ['sledaiArthritis', 4],
        ['sledaiMyositis', 4],
        ['sledaiUrinaryCasts', 4],
        ['sledaiHematuria', 4],
        ['sledaiProteinuria', 4],
        ['sledaiPyuria', 4],
        ['sledaiRash', 2],
        ['sledaiAlopecia', 2],
        ['sledaiMucosalUlcers', 2],
        ['sledaiPleurisy', 2],
        ['sledaiPericarditis', 2],
        ['sledaiLowComplement', 2],
        ['sledaiIncreasedDNABinding', 2],
        ['sledaiFever', 1],
        ['sledaiThrombocytopenia', 1],
        ['sledaiLeukopenia', 1]
    ];

    let hasAny = false;
    const total = items.reduce(function (sum, item) {
        const key = item[0];
        const weight = item[1];
        const active = datos && (
            datos[key] === true ||
            datos[key] === 'true' ||
            datos[key] === 'SI' ||
            datos[key] === 'Sí' ||
            datos[key] === 'si' ||
            datos[key] === '1' ||
            datos[key] === 1
        );
        if (active) hasAny = true;
        return sum + (active ? weight : 0);
    }, 0);

    return hasAny ? total : '';
}

// ============================================================
// SLICC/ACR SDI (Systemic Lupus International Collaborating Clinics Damage Index)
// Entrada estructurada por dominios/subtotales (no checklist individual).
// ============================================================
const DOMINIOS_SDI = [
        ['sliccOcular', 0, 2],
        ['sliccNeuropsychiatric', 0, 6],
        ['sliccRenal', 0, 3],
        ['sliccPulmonary', 0, 5],
        ['sliccCardiovascular', 0, 6],
        ['sliccPeripheralVascular', 0, 5],
        ['sliccGastrointestinal', 0, 6],
        ['sliccMusculoskeletal', 0, 7],
        ['sliccSkin', 0, 3],
        ['sliccEndocrineDiabetes', 0, 1],
        ['sliccGonadal', 0, 1],
        ['sliccMalignancy', 0, 2]
    ];

// REU-01. Solo se puntúan subtotales enteros documentados. Un 0 sí es dato.
function revisarDominios(datos, dominios) {
    let validos = 0, suma = 0, informados = 0;
    for (const [id, min, max, peso = 1, excluido] of dominios) {
        const raw = datos?.[id];
        if (raw == null || /^(?:ND|NA|N\/A|---)?$/i.test(String(raw).trim())) continue;
        informados++;
        if (!['number', 'string'].includes(typeof raw) || !/^\d+$/.test(String(raw).trim())) continue;
        const valor = Number(raw);
        if (valor < min || valor > max || valor === excluido) continue;
        validos++;
        suma += valor * peso;
    }
    const completo = validos === dominios.length;
    return { validos, informados, completo, total: completo ? suma : '' };
}

function calcularSLICCSDI(datos) {
    return revisarDominios(datos, DOMINIOS_SDI).total;
}

// Nunca reescribir ni suplir una cifra del libro. Los agregados sin detalle
// siguen siendo consultables, identificados como históricos.
function revisarIndiceRegistrado(datos, campo, valor) {
    const dominios = campo === 'sliccSdi' ? DOMINIOS_SDI : campo === 'essdaiResult' ? DOMINIOS_ESSDAI : null;
    if (!dominios) return { valor, historico: false };
    const revision = revisarDominios(datos, dominios);
    const numerico = ['string', 'number'].includes(typeof valor) && /^\d+(?:[.,]0+)?$/.test(String(valor).trim());
    const historico = numerico && !revision.informados;
    const coincide = revision.completo && numerico && Number(String(valor).replace(',', '.')) === revision.total;
    return { valor: historico || coincide ? valor : '', historico };
}

function textoIndiceRegistrado(datos, campo, valor) {
    const lectura = revisarIndiceRegistrado(datos, campo, valor);
    return String(lectura.valor) + (lectura.historico ? ' (histórico sin desglose verificable)' : '');
}

function informarCobertura(id, datos, dominios) {
    const aviso = document.getElementById(id);
    if (!aviso) return;
    const { validos, informados, completo } = revisarDominios(datos, dominios);
    aviso.textContent = validos + '/' + dominios.length + ' dominios válidos' +
        (informados > validos ? ' · Revisa los valores fuera de rango' : completo ? '' : ' · Sin total hasta completar');
}

// ============================================================
// ESSPRI (EULAR Sjögren's Syndrome Patient Reported Index)
// PROM: media de sequedad, dolor y fatiga (0-10).
// ============================================================
function calcularESSPRI(datos) {
    const rawValues = [datos?.esspriSequedad, datos?.esspriDolor, datos?.esspriFatiga];
    if (!hasAllValues(rawValues)) return '';

    const sequedad = parseNumberInRange(datos.esspriSequedad, 0, 10);
    const dolor = parseNumberInRange(datos.esspriDolor, 0, 10);
    const fatiga = parseNumberInRange(datos.esspriFatiga, 0, 10);
    if (!allFinite([sequedad, dolor, fatiga])) return '';

    return formatFixed(calculateMean([sequedad, dolor, fatiga]), 2);
}

// ============================================================
// ESSDAI (EULAR Sjögren's Syndrome Disease Activity Index)
// 12 dominios con niveles 0-3 y pesos específicos.
// ============================================================
// Seror et al. doi:10.1136/rmdopen-2014-000022. El SNC no admite nivel bajo.
// [campo, mínimo, máximo, peso, nivel excluido]. Los niveles no se renumeran.
const DOMINIOS_ESSDAI = [
        ['essdaiConstitutional', 0, 2, 3],
        ['essdaiLymphadenopathy', 0, 3, 4],
        ['essdaiGlandular', 0, 2, 2],
        ['essdaiArticular', 0, 3, 2],
        ['essdaiCutaneous', 0, 3, 3],
        ['essdaiPulmonary', 0, 3, 5],
        ['essdaiRenal', 0, 3, 5],
        ['essdaiMuscular', 0, 3, 6],
        ['essdaiPeripheralNervousSystem', 0, 3, 5],
        ['essdaiCentralNervousSystem', 0, 3, 5, 1],
        ['essdaiHematological', 0, 3, 2],
        ['essdaiBiological', 0, 2, 1]
    ];

function calcularESSDAI(datos) {
    return revisarDominios(datos, DOMINIOS_ESSDAI).total;
}

if (typeof HubTools !== 'undefined') {
    HubTools.scores.calcularBASDAI = calcularBASDAI;
    HubTools.scores.calcularBASFI = calcularBASFI;
    HubTools.scores.calcularASDAS = calcularASDAS;
    HubTools.scores.calcularHAQ = calcularHAQ;
    HubTools.scores.calcularLEI = calcularLEI;
    HubTools.scores.calcularRAPID3 = calcularRAPID3;
    HubTools.scores.calcularMDA = calcularMDA;
    HubTools.scores.calcularDAPSA = calcularDAPSA;
    HubTools.scores.calcularDAS28 = calcularDAS28;
    HubTools.scores.calcularCDAI = calcularCDAI;
    HubTools.scores.calcularSDAI = calcularSDAI;
    HubTools.scores.calcularSLEDAI2K = calcularSLEDAI2K;
    HubTools.scores.revisarIndiceRegistrado = revisarIndiceRegistrado;
    HubTools.scores.textoIndiceRegistrado = textoIndiceRegistrado;
    HubTools.scores.coberturaSDI = datos => informarCobertura('coberturaSDI', datos, DOMINIOS_SDI);
    HubTools.scores.calcularSLICCSDI = calcularSLICCSDI;
    HubTools.scores.calcularESSPRI = calcularESSPRI;
    HubTools.scores.coberturaESSDAI = datos => informarCobertura('coberturaESSDAI', datos, DOMINIOS_ESSDAI);
    HubTools.scores.calcularESSDAI = calcularESSDAI;
    HubTools.scores.categorizeScore = categorizeScore;
    HubTools.scores.resolverPcrParaCalculadora = resolverPcrParaCalculadora;
    HubTools.scores.normalizarUnidadPcr = normalizarUnidadPcr;
    HubTools.scores.PCR_UNIDADES_SOPORTADAS = [PCR_UNIDAD_MG_L, PCR_UNIDAD_MG_DL];
}
