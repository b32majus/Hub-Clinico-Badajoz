// #1181 · Solo Dermatología. El turno y la identidad pertenecen al controlador de Derma.
import { zonas as zones, lesiones, celda, analizarExploracion, comparar, diaValido } from './hs_actividad.mjs';
import { dlqiResult, DLQI_QUESTIONS, dlqiOptionsFor, DLQI_Q7_DETAIL_OPTIONS } from './pso_dlqi.js';
import { consultaConjunta, inicioConjunta, validaConjunta } from './hs_conjunta.js';
import { CLAVE_SESION_DERMA, VERSION_SESION_DERMA } from './pso_turno.js';
let conjunta = null;
const nombres = {
    ID01: 'CIP',
    ID02: 'Nombre y apellidos',
    ID03: 'N.º de historia del centro',
    ID04: 'Fecha de nacimiento',
    ID05: 'Sexo registrado',
    ID06: 'Edad en la visita',
    ID07: 'Fecha de la visita',
    ID08: 'Centro',
    ID09: 'Profesional responsable',
    ID10: 'Patología',
    ID11: 'Tipo de consulta',
    ID12: 'Clave de visita',
    ID13: 'Clave de episodio de HS',
    ID14: 'Visita de referencia',
    ID15: 'Fecha de referencia',
    ID16: 'Versión y procedencia',
    HI01: 'Procedencia inicial',
    HI02: 'Motivo de atención',
    HI03: 'Situación diagnóstica',
    HI04: 'Diagnóstico codificado',
    HI05: 'Inicio de síntomas',
    HI06: 'Edad de inicio declarada',
    HI07: 'Fecha del diagnóstico de HS',
    HI08: 'Demora diagnóstica',
    HI09: 'Tiempo de evolución revisado',
    HI10: 'Antecedente familiar de HS',
    HI11: 'Parentesco',
    HI12: 'Recurrencia previa',
    HI13: 'Fenotipo y clasificación',
    HI14: 'Zonas afectadas históricamente',
    HA01: 'Tabaquismo',
    HA02: 'Cigarrillos diarios',
    HA03: 'Años de consumo',
    HA04: 'Tiempo sin fumar',
    HA05: 'Exposición acumulada',
    HA06: 'Consumo de alcohol',
    HA07: 'Vino o cerveza',
    HA08: 'Destilados',
    HA09: 'Consumo en UBE',
    HA10: 'Nivel educativo',
    HA11: 'Peso actual',
    HA12: 'Talla',
    HA13: 'IMC',
    CO01: 'Diabetes',
    CO02: 'Hipertensión arterial',
    CO03: 'Dislipemia',
    CO04: 'Obesidad',
    CO05: 'Síndrome metabólico',
    CO06: 'Antecedentes cardiovasculares',
    CO07: 'Insuficiencia cardíaca',
    CO08: 'Esteatosis hepática',
    CO09: 'Enfermedad inflamatoria intestinal',
    CO10: 'Enfermedad de Crohn',
    CO11: 'Colitis ulcerosa',
    CO12: 'Artritis',
    CO13: 'Psoriasis',
    CO14: 'Acné',
    CO15: 'Acné conglobata',
    CO16: 'Sinus pilonidal',
    CO17: 'Síndrome de ovario poliquístico',
    CO18: 'Depresión',
    CO19: 'Ansiedad',
    CO20: 'Síndromes PASH / PAPASH',
    CO21: 'Pioderma gangrenoso',
    CO22: 'Foliculitis decalvante',
    CO23: 'Infección grave o activa',
    CO24: 'Infecciones recurrentes',
    CO25: 'Tuberculosis activa',
    CO26: 'Enfermedad desmielinizante',
    CO27: 'Antecedente oncológico reciente',
    CO28: 'Fragilidad o pluripatología',
    CO29: 'Candidiasis de repetición',
    CO30: 'Tipo de diabetes',
    CO31: 'Otros antecedentes',
    CO32: 'Alergias o intolerancias',
    CO33: 'Reacción descrita',
    EV01: 'Evolución desde última visita',
    EV02: 'Inicio del intervalo',
    EV03: 'Brotes en tres meses',
    EV04: 'Brotes en doce meses',
    EV05: 'Brotes desde visita anterior',
    EV06: 'Urgencias por HS',
    EV07: 'Antibióticos por HS',
    EV08: 'Brote con urgencias',
    EV09: 'Brote con cirugía',
    EV10: 'Brote con antibiótico',
    EV11: 'Baja laboral',
    EV12: 'Impacto laboral',
    EV13: 'Impacto sexual referido',
    EX01: 'Alcance de exploración',
    EX02: 'Fecha de exploración',
    EX03: 'Identificador de exploración',
    EX04: 'Método del recuento',
    EX05: 'Cobertura global confirmada',
    EX06: 'Resumen de localización actual',
    EX07: 'Hurley clásico global',
    EX08: 'Hurley refinado',
    EX09: 'Limitación funcional',
    EX10: 'Tipo de limitación',
    ZO01: 'Región principal',
    ZO02: 'Lateralidad',
    ZO03: 'Detalle de otra región',
    ZO04: 'Extensión a otra región',
    ZO05: 'Estado de la zona',
    ZO06: 'Nódulos inflamatorios por zona',
    ZO07: 'Abscesos por zona',
    ZO08: 'Túneles drenantes por zona',
    ZO09: 'Túneles no drenantes por zona',
    ZO10: 'Cicatrices por zona',
    ZO11: 'Descripción de cicatrices',
    ZO12: 'Túneles crónicos',
    ZO13: 'Hurley clásico regional',
    ZO14: 'Otras lesiones',
    ZO15: 'Región original y versión',
    AC01: 'Nódulos inflamatorios totales',
    AC02: 'Abscesos totales',
    AC03: 'Túneles drenantes totales',
    AC04: 'Túneles no drenantes totales',
    AC05: 'IHS4 clínico',
    AC06: 'Gravedad por IHS4',
    AC07: 'Línea terapéutica evaluada',
    AC08: 'Referencia basal confirmada',
    AC09: 'Fecha del basal',
    AC10: 'IHS4 basal',
    AC11: 'Tiempo desde basal',
    AC12: 'Reducción desde basal',
    AC13: 'Respuesta IHS4-55',
    AC14: 'Medición previa comparable',
    AC15: 'Diferencia entre visitas',
    AC16: 'Reducción intervisita',
    AC17: 'Motivo de no evaluación',
    HS01: 'Estado de síntomas',
    HS02: 'Instrumento y versión de síntomas',
    HS03: 'Fecha de respuesta y periodo',
    HS04: 'Dolor cutáneo por HS',
    HS05: 'Prurito por HS',
    HS06: 'Olor percibido por HS',
    HS07: 'Cantidad de supuración por HS',
    HS08: 'Completitud de síntomas',
    DL01: 'Versión y lengua del DLQI',
    DL02: 'Fecha de respuesta DLQI',
    DL03: 'DLQI 1 · Síntomas de la piel',
    DL04: 'DLQI 2 · Malestar o cohibición',
    DL05: 'DLQI 3 · Actividades domésticas',
    DL06: 'DLQI 4 · Elección de ropa',
    DL07: 'DLQI 5 · Ocio y vida social',
    DL08: 'DLQI 6 · Actividad deportiva',
    DL09: 'DLQI 7 · Trabajo o estudios',
    DL10: 'DLQI 8 · Relaciones cercanas',
    DL11: 'DLQI 9 · Vida sexual',
    DL12: 'DLQI 10 · Carga del tratamiento',
    DL13: 'DLQI 7 · Grado de repercusión',
    DL14: 'Respuestas válidas DLQI',
    DL15: 'Puntuación DLQI',
    DL16: 'Interpretación DLQI',
    DL17: 'Motivo de DLQI incompleto',
    EC01: 'Situación de ecografía',
    EC02: 'Identificador de estudio',
    EC03: 'Motivo de estudio',
    EC04: 'Fecha de solicitud',
    EC05: 'Fecha de realización',
    EC06: 'Centro de ecografía',
    EC07: 'Cobertura ecográfica',
    EC08: 'Técnica',
    EC09: 'Frecuencia',
    EC10: 'Zona ecográfica',
    EC11: 'Lado ecográfico',
    EC12: 'Tipo de hallazgo',
    EC13: 'Cantidad de hallazgos',
    EC14: 'Extensión anatómica',
    EC15: 'Longitud ecográfica',
    EC16: 'Anchura ecográfica',
    EC17: 'Espesor ecográfica',
    EC18: 'Profundidad ecográfica',
    EC19: 'Actividad Doppler',
    EC20: 'Fibrosis',
    EC21: 'Estudio de referencia',
    EC22: 'Evolución ecográfica',
    EC23: 'Implicación quirúrgica',
    EC24: 'Referencia al informe',
    TX01: 'Revisión de medicación',
    TX02: 'Identificador de línea',
    TX03: 'Estado de la línea',
    TX04: 'Grupo terapéutico',
    TX05: 'Medicamento seleccionado',
    TX06: 'Principio activo',
    TX07: 'Presentación',
    TX08: 'Código nacional',
    TX09: 'Marca comercial solicitada',
    TX10: 'Dosis de la línea',
    TX11: 'Unidad de dosis',
    TX12: 'Vía de administración',
    TX13: 'Otra vía',
    TX14: 'Pauta',
    TX15: 'Inducción',
    TX16: 'Detalle de inducción',
    TX17: 'Fecha de inicio real',
    TX18: 'Fecha de finalización',
    TX19: 'Duración documentada',
    TX20: 'Motivo de finalización',
    TX21: 'Respuesta a la línea',
    TX22: 'Adherencia declarada',
    TX23: 'Nota excepcional de tratamiento',
    TX24: 'Decisión terapéutica por línea',
    TX25: 'Razón de la decisión',
    TX26: 'Acontecimiento adverso',
    TX27: 'Descripción del acontecimiento',
    TX28: 'Fecha del acontecimiento',
    TX29: 'Actuación ante el evento',
    PB01: 'Necesidad de estudio',
    PB02: 'Analítica solicitada',
    PB03: 'Analítica realizada',
    PB04: 'Determinación',
    PB05: 'Resultado analítico',
    PB06: 'Unidad de resultado',
    PB07: 'Medicina Preventiva solicitada',
    PB08: 'Revisión por Preventiva',
    PB09: 'Cribado de tuberculosis',
    PB10: 'Hepatitis B',
    PB11: 'Hepatitis C',
    PB12: 'VIH',
    PB13: 'Revisión vacunal',
    PB14: 'Vacuna o dosis',
    PB15: 'Pauta frente a VHB',
    PB16: 'Autorización clínica de inicio',
    PB17: 'Incidencia prebiológica',
    FH01: 'Necesidad de solicitud',
    FH02: 'Identificador de solicitud',
    FH03: 'Línea solicitada',
    FH04: 'Justificación clínica',
    FH05: 'Analítica completa reciente',
    FH06: 'Vacunación completa o revisada',
    FH07: 'Ningún condicionante D19',
    FH08: 'Doxiciclina o clindamicina previa',
    FH09: 'Rifampicina y clindamicina previas',
    FH10: 'Otros antibióticos previos',
    FH11: 'Detalle de otros antibióticos',
    FH12: 'Adalimumab previo',
    FH13: 'Duración de adalimumab',
    FH14: 'Motivo de fin de adalimumab',
    FH15: 'Otros biológicos previos',
    FH16: 'Detalle de otros biológicos',
    FH17: 'Revisión de D19',
    FH18: 'Estado devuelto por Farmacia',
    MD01: 'Motivo de valoración conjunta',
    MD02: 'Servicio de procedencia',
    MD03: 'Situación de la derivación',
    MD04: 'Fecha de sesión conjunta',
    MD05: 'Presencia del paciente',
    MD06: 'Servicio participante',
    MD07: 'Profesional y función',
    MD08: 'Última monográfica',
    MD09: 'Resumen dermatológico',
    MD10: 'Valoración de Dermatología',
    MD11: 'Valoración quirúrgica',
    MD12: 'Otras aportaciones',
    MD13: 'Acuerdo conjunto',
    MD14: 'Razón de decisión diferida',
    MD15: 'Destino tras la conjunta',
    MD16: 'Comité de HS',
    MD17: 'Participantes del comité',
    MD18: 'Resolución del comité',
    CX01: 'Antecedente quirúrgico de HS',
    CX02: 'Valoración de cirugía',
    CX03: 'Clave de intervención',
    CX04: 'Zona quirúrgica y lado',
    CX05: 'Servicio destinatario',
    CX06: 'Prioridad',
    CX07: 'Técnica prevista',
    CX08: 'Aceptación de propuesta',
    CX09: 'Lista de espera',
    CX10: 'Programación',
    CX11: 'Intervención realizada',
    CX12: 'Fecha real de intervención',
    CX13: 'Lugar de actuación',
    CX14: 'Equipo operador real',
    CX15: 'Técnica aplicada',
    CX16: 'Resultado quirúrgico',
    CX17: 'Complicación documentada',
    CX18: 'Curas y control inmediato',
    CX19: 'Alta quirúrgica',
    CX20: 'Destino del retorno',
    CX21: 'Responsable de citar',
    CX22: 'Responsable de comprobar retorno',
    CX23: 'Fecha o plazo previsto de retorno',
    CX24: 'Retorno comprobado',
    CX25: 'Fecha efectiva de retorno',
    PL01: 'Plan asistencial',
    PL02: 'Acción pendiente',
    PL03: 'Responsable de la acción',
    PL04: 'Plazo de la acción',
    PL05: 'Estado de la acción',
    PL06: 'Continuidad dermatológica',
    PL07: 'Próxima revisión',
    PL08: 'Destino de próxima revisión',
    PL09: 'Criterio de alta',
    PL10: 'Comentario excepcional',
    PL11: 'Estado de completitud',
    PL12: 'Estado de la visita',
    PL13: 'Versión del registro',
};
const flagIds = ['CO01', 'CO05', 'CO06', 'CO07', 'CO23', 'CO24', 'CO25', 'CO26', 'CO27', 'CO28', 'CO29', 'FH07'];
const name = (i) => nombres[i] || i,
    pick = 'Seleccionar…';
const host = document.getElementById('hsVisit'),
    root = host.attachShadow({ mode: 'open' });
const alias = { nm: 'patientName', birth: 'birthDate', date: 'visitDate', HI03: 'dxStatus' };
const $ = (id) => (alias[id] ? document.getElementById(alias[id]) : root.getElementById(id));
let fu = false,
    S = null,
    ids = [],
    seq = 0,
    save,
    ctx;
const patient = () => ctx.patient;

const esc = (t) =>
        String(t ?? '')
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;'),
    icons = {
        person: 'M12 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8 M4 21a8 7 0 0 1 16 0',
        new: 'M12 5v14 M5 12h14 M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
        follow: 'M3 11a9 9 0 1 1 3 8 M3 4v7h7 M12 7v5l4 2',
        book: 'M5 4h14v17H5z M9 2h6v4H9z M8 11h8 M8 15h5',
        drug: 'M5 19a5 5 0 0 1 0-7L12 5a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7 0 M8 9l7 7',
        pulse: 'M2 12h5l3-9 4 18 3-9h5',
        map: 'M4 3l6 3 5-3 6 3v15l-6-3-5 3-6-3z M10 6v15 M15 3v15',
        check: 'M4 13l5 5L20 6',
        heart: 'M12 21L3 12C-2 4 8 0 12 7c4-7 14-3 9 5z',
        info: 'M12 10v7 M12 6v.4 M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
        doc: 'M6 3h8l5 5v13H6z M14 3v5h5 M9 12h7 M9 16h6',
    };
const ic = (k) =>
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    icons[k] +
    '"/></svg>';

const yn = 'Sí|No|Desconocido';
const get = (id) => $(id)?.value ?? '',
    v = (k) => S[k] ?? '',
    radio = (k) => root.querySelector('input[name="' + k + '"]:checked')?.value || '',
    num = (s) => (s !== '' && Number.isFinite(+s) ? +s : null),
    fmt = (d) => (d ? d.split('-').reverse().join('/') : '—'),
    grid = (a, c = '') => '<div class="grid ' + c + '">' + a + '</div>',
    note = (t) => '<p class="sub">' + t + '</p>',
    box = (t) => '<div class="box stack">' + t + '</div>',
    fold = (t, a, op = false) =>
        '<details class="fold" ' +
        (op ? 'open' : '') +
        '><summary>' +
        t +
        '</summary><div class="foldbody">' +
        a +
        '</div></details>',
    opt = (a, z, ph = pick) =>
        '<option value="">' +
        esc(ph) +
        '</option>' +
        (Array.isArray(a) ? a : a.split('|'))
            .map((t) => '<option ' + (String(t) === String(z) ? 'selected' : '') + '>' + esc(t) + '</option>')
            .join('');
function field(k, t = '', type = 'text', extra = '', c = '') {
    let value = v(k),
        title = esc(t || name(k)),
        a = ' class="nx-campo__control" data-k="' + k + '" id="' + k + '" ' + extra;
    return (
        '<div class="nx-campo ' +
        c +
        '"><label class="nx-campo__etiqueta" for="' +
        k +
        '">' +
        title +
        '</label>' +
        (Array.isArray(type) || type.includes('|')
            ? '<select' + a + '>' + opt(type, value) + '</select>'
            : type === 'area'
              ? '<textarea rows="2" ' + a + '>' + esc(value) + '</textarea>'
              : '<input autocomplete="off" type="' +
                type +
                '" ' +
                a +
                ' value="' +
                esc(value) +
                '" ' +
                (type === 'number' ? 'min="0"' : '') +
                '>') +
        '</div>'
    );
}
const f = field,
    sel = (k, t, options = yn) => f(k, t, options),
    dt = (k, t, a = '') => f(k, t, 'date', a),
    nu = (k, t, a = '') => f(k, t, 'number', a),
    ro = (k, t, pl = 'Sin dato acreditado') => f(k, t, 'text', 'readonly placeholder="' + pl + '"'),
    check = (k, t) =>
        '<label class="check"><input type="checkbox" data-k="' +
        k +
        '" id="' +
        k +
        '" ' +
        (v(k) ? 'checked' : '') +
        '>' +
        t +
        '</label>',
    when = (id, a) => '<div id="' + id + '" class="stack" hidden>' + a + '</div>',
    but = (t, js, c = 'btn') =>
        '<button type="button" class="' + c + '" data-action="' + esc(js) + '">' + t + '</button>';
function chips(k, t, opts, multi = true) {
    return (
        '<div class="group" role="group" aria-label="' +
        esc(t) +
        '"><div class="label">' +
        t +
        '</div><div class="chips">' +
        (Array.isArray(opts) ? opts : opts.split('|'))
            .map(
                (o, i) =>
                    '<label class="chip"><input type="' +
                    (multi ? 'checkbox' : 'radio') +
                    '" data-k="' +
                    (multi ? k + '_' + i : k) +
                    '" name="' +
                    k +
                    '" value="' +
                    esc(o) +
                    '" ' +
                    ((multi ? v(k + '_' + i) : v(k) === o) ? 'checked' : '') +
                    '>' +
                    esc(o) +
                    '</label>',
            )
            .join('') +
        '</div></div>'
    );
}
function block(id, t, icon, a, hint = '', op = false) {
    ids.push([id, t]);
    return (
        '<details class="block" id="b' +
        id +
        '" ' +
        (op ? 'open' : '') +
        '><summary>' +
        ic(icon) +
        '<span>' +
        t +
        '</span><span class="sub" id="badge' +
        id +
        '">' +
        hint +
        '</span></summary><div class="inner">' +
        a +
        '</div></details>'
    );
}
function go(id) {
    let e = $('b' + id);
    if (!e) return;
    e.open = true;
    e.scrollIntoView({ block: 'start' });
    e.querySelector('summary').focus({ preventScroll: true });
    $('jump').value = '';
}
function show(t, a) {
    $('modalTitle').textContent = t;
    $('dialogbody').innerHTML = a;
    if (!$('dialog').open) $('dialog').showModal();
    $('dialog').scrollTop = 0;
}
function closeD() {
    $('dialog').close();
    $('dialogbody').innerHTML = '';
}
function history() {
    return !fu
        ? ''
        : S.history
          ? '<div class="stat history"><span>Anterior <b>18/11/2026</b></span><span>IHS4 <b>12</b></span><span>DLQI <b>8/30</b></span><span>Inicio de línea <b>02/09/2026</b></span><span class="sub">Referencia histórica · sin trasladar a hoy</span></div>'
          : '<div class="alert history">Este ejemplo no tiene una visita anterior de ' +
            'HS' +
            '. Se permite revisar la propuesta sin crear antecedentes ficticios.</div>';
}
function hist() {
    return block(
        'HI',
        'Historia y motivo de consulta',
        'book',
        chips('reason', 'Motivo de atención', 'Estudio|Control|Brote|Respuesta|Cirugía|Retorno|Otro') +
            (S.history
                ? '<div class="stat">Historia del 18/11/2026 · Inicio en 2019 · Diagnóstico en 2021 · Procedencia de Primaria</div>' +
                  check('revhi', 'He revisado los antecedentes recuperados')
                : '') +
            fold(
                'Historia de la enfermedad',
                grid(
                    sel('HI01', 'Procedencia', 'Primaria|Urgencias|Otro servicio|Traslado|Otra') +
                        f('HI05', 'Inicio de síntomas', 'text', 'placeholder="Año o fecha"') +
                        nu('HI06', 'Edad de inicio declarada · años') +
                        f('HI07', 'Fecha del diagnóstico', 'text', 'placeholder="Año o fecha"') +
                        f('HI09', 'Tiempo de evolución', 'text', 'placeholder="Duración y unidad"') +
                        sel('HI10', 'Antecedentes familiares'),
                ) +
                    when('family', chips('HI11', 'Parentesco', 'Padre|Madre|Hermanos|Hijos|Otros')) +
                    (grid(sel('HI12', 'Recurrencia previa') + f('HI13', 'Fenotipo · opcional')) +
                        chips('HI14', 'Zonas afectadas previamente', zones)),
                !fu,
            ) +
            fold(
                'Identificación complementaria',
                grid(
                    f('ID03', 'N.º de historia local · opcional') +
                        f(
                            'precision',
                            'Solo año de nacimiento',
                            'number',
                            'placeholder="Si no se conoce la fecha"',
                        ),
                ) +
                    note(
                        'Si se registra solo el año, se deja vacía la fecha completa. No se asigna un cumpleaños.',
                    ),
            ),
        fu ? 'Revisar antecedentes' : 'Procedencia e inicio',
        !fu,
    );
}
function evolution() {
    return block(
        'EV',
        fu ? 'Evolución y brotes' : 'Brotes y repercusión',
        'pulse',
        (fu ? chips('EV01', 'Desde la visita anterior', 'Mejor|Igual|Peor|Fluctuante|No valorable', false) : '') +
            grid(
                (fu ? nu('EV05', 'Brotes desde la visita anterior') : '') +
                    nu('EV03', 'Brotes en 3 meses') +
                    nu('EV04', 'Brotes en 12 meses') +
                    nu('EV06', 'Urgencias por HS · 6 meses') +
                    nu('EV07', 'Ciclos antibióticos · 6 meses'),
            ) +
            fold(
                'Detalles de brotes e impacto personal',
                grid(
                    sel('EV08') +
                        sel('EV09') +
                        sel('EV10') +
                        nu('EV11', 'Días de baja · 6 meses') +
                        sel('EV12', '', 'Sí|No|No procede|No consta') +
                        sel('EV13', '', 'Sí|No|Sin respuesta'),
                ),
            ),
        S.history ? 'Desde el 18/11/2026' : 'Intervalos independientes',
        fu,
    );
}
function risk() {
    let co = (a, b) =>
        '<div class="risk">' +
        Array.from({ length: b - a + 1 }, (_, i) => 'CO' + String(i + a).padStart(2, '0'))
            .map((k) => sel(k, '', 'Sí|No|Sospecha|Desconocido'))
            .join('') +
        '</div>';
    return block(
        'CO',
        'Antecedentes, hábitos y antropometría',
        'heart',
        (S.history
            ? '<div class="stat">18/11/2026 · HTA declarada · Talla 168 cm · Nunca fumó</div>' +
              check('revco', 'Antecedentes revisados sin cambios')
            : '') +
            grid(
                nu('HA11', 'Peso actual · kg', 'step="any"') +
                    nu('HA12', 'Talla · cm', 'step="any"') +
                    ro('imc', 'IMC · kg/m²', 'Pendiente de peso y talla') +
                    sel('HA01', 'Tabaco', 'Activo|Exfumador|Nunca|Desconocido'),
            ) +
            when(
                'smoking',
                grid(
                    nu('HA02', 'Cigarrillos / día') +
                        nu('HA03', 'Años de consumo') +
                        f('HA04', 'Tiempo sin fumar') +
                        nu('HA05', 'Paquetes-año declarados', 'step="any"'),
                ),
            ) +
            fold(
                'Otros hábitos y contexto',
                grid(sel('HA06', 'Alcohol') + f('HA10', 'Nivel educativo')) +
                    when(
                        'alcohol',
                        grid(
                            nu('HA07', 'Vino o cerveza / semana') +
                                nu('HA08', 'Destilados / semana') +
                                nu('HA09', 'UBE / semana'),
                        ),
                    ),
            ) +
            note(
                'Un campo sin revisar queda sin respuesta. Los condicionantes de la solicitud se confirman al preparar D19.',
            ) +
            fold(
                'Cardiometabólicos y digestivos',
                co(1, 11) + when('diab', sel('CO30', '', 'Tipo 1|Tipo 2|Otro|Sin precisar')),
            ) +
            fold('Inflamatorios, dermatológicos y salud mental', co(12, 22)) +
            fold('Condicionantes terapéuticos', co(23, 29) + f('CO31')) +
            fold(
                'Alergias e intolerancias',
                sel('CO32', '', 'Sin alergias conocidas|Alergia|Intolerancia|Desconocido') +
                    when('allergic', grid(f('allergen', 'Agente') + f('CO33'))),
            ),
        'Talla, peso y riesgos',
    );
}
const addBtn = (key, t) => but(ic('new') + t, 'add:' + key);
function removeBtn(key, id) {
    return but('Quitar', 'remove:' + key + ':' + id, 'link');
}
function matriz() {
    const rows = zones
        .map(
            (z, i) =>
                '<tr id="reg' +
                i +
                '"><th scope="row">' +
                esc(z) +
                (i === zones.length - 1 ? f('otraZona', 'Especificar') : '') +
                '</th>' +
                lesiones
                    .map(
                        (t, j) =>
                            '<td><label><span class="mobileLabel">' +
                            t +
                            '</span><input aria-label="' +
                            esc(z + ' · ' + t) +
                            '" data-k="' +
                            celda(i, j) +
                            '" id="' +
                            celda(i, j) +
                            '" class="count" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="—" value="' +
                            esc(v(celda(i, j))) +
                            '"></label></td>',
                    )
                    .join('') +
                '</tr>',
        )
        .join('');
    return (
        '<div class="matrixScroll"><table aria-label="Lesiones por región"><colgroup><col class="region"><col span="4"></colgroup><thead><tr><td colspan="5"><div id="matrixSummary" class="stat" role="status"></div></td></tr><tr><th>Región y lado</th>' +
        lesiones
            .map((t, j) => '<th>' + t + '<small>' + ['× 1', '× 2', 'No puntúan', '× 4'][j] + '</small></th>')
            .join('') +
        '</tr></thead><tbody>' +
        rows +
        '</tbody><tfoot><tr><th>Totales registrados</th>' +
        lesiones.map((t, j) => '<td id="total' + j + '"></td>').join('') +
        '</tr></tfoot></table></div>'
    );
}
function exam() {
    return block(
        'EX',
        'Exploración y actividad · IHS4',
        'map',
        grid(
            sel('EX01', 'Alcance de la exploración', 'Completa|Focal|No realizada') +
                dt('EX02', 'Fecha si difiere de la visita'),
        ) +
            (conjunta
                ? '<div id="focalZone">' + f('spot', 'Área explorada en la valoración focal') + '</div>'
                : '') +
            '<div id="matrixPanel" class="stack">' +
            note(
                'Introduce las lesiones en su localización. Cada lesión cuenta una vez. Los subtotales cambian al escribir. No incluyas hallazgos ecográficos.',
            ) +
            matriz() +
            '<div class="line">' +
            but('Confirmar ceros en zonas iniciadas', 'zeros') +
            but('Sin lesiones en toda la exploración', 'healthy') +
            '</div>' +
            when(
                'collision',
                check(
                    'distintas',
                    'He comprobado que las fístulas drenantes y no drenantes corresponden a lesiones distintas.',
                ),
            ) +
            check(
                'EX05',
                'Confirmo que he completado la exploración global, sin zonas afectadas omitidas ni recuentos duplicados.',
            ) +
            note('Las zonas vacías quedan sin registro regional. El cero global requiere confirmación explícita.') +
            '<div id="ih" class="stat" role="status"></div>' +
            (S.history
                ? fold(
                      'Comparar con el basal de la línea',
                      sel('AC07', 'Línea evaluada', ['Biológico A · demo']) +
                          check('AC08', 'Confirmo el basal del 02/09/2026 · IHS4 de 20 en la misma línea') +
                          '<div class="stat" id="response"></div>' +
                          note(
                              'La respuesta IHS4-55 utiliza el basal confirmado. La diferencia respecto al 18/11/2026 se muestra aparte.',
                          ),
                      true,
                  )
                : note('Sin basal de línea acreditado. No se evalúa IHS4-55.')) +
            fold(
                'Hurley clásico y refinado · opcionales',
                grid(
                    sel('EX07', 'Clásico global', 'I|II|III') + sel('EX08', 'Refinado', 'IA|IB|IC|IIA|IIB|IIC|III'),
                ),
            ) +
            fold(
                'Cicatrices, daño y Hurley regional',
                sel('zonaDano', 'Región y lado', zones) + '<div class="stack" id="damageFields"></div>',
            ) +
            '</div>' +
            fold(
                'Limitación funcional',
                sel('EX09', '', 'Sí|No|Sin valorar') +
                    when('lim', chips('EX10', 'Tipo de limitación', 'Movilidad|Sedestación|Actividad|Otra')),
            ),
        'Sin evaluar',
    );
}
function mostrarDano() {
    const i = zones.indexOf(get('zonaDano'));
    const k = 'dan' + i + '_';
    set(
        'damageFields',
        i < 0
            ? ''
            : grid(
                  sel(k + 'scar', 'Cicatrices', 'Presencia|Ausencia|Sin evaluar') +
                      f(k + 'desc', 'Descripción de cicatrices') +
                      sel(k + 'cronica', 'Túneles crónicos') +
                      sel(k + 'hu', 'Hurley regional', 'I|II|III') +
                      f(k + 'extra', 'Otras lesiones o extensión'),
              ),
    );
}
function ceros(sano) {
    const diagnostico = analizarExploracion(S);
    if (sano && get('EX01') !== 'Completa') {
        show(
            'Exploración global pendiente',
            note('La ausencia global de lesiones solo se puede registrar en una exploración completa.'),
        );
        return;
    }
    if (sano && (diagnostico.errores.length || diagnostico.totales.some((x) => x > 0))) {
        show(
            'Revisar el recuento',
            note('Hay lesiones o cantidades no válidas. Este botón no sobrescribe recuentos.'),
        );
        return;
    }
    if (!sano && !diagnostico.filas.length) {
        show(
            'Sin zonas iniciadas',
            note('Introduce al menos un recuento o declara una exploración completa sin lesiones.'),
        );
        return;
    }
    if (
        !confirm(
            sano
                ? '¿Confirmas ausencia de lesiones tras explorar todas las regiones? Se registrará cero en todo el mapa estándar.'
                : '¿Has comprobado que no hay lesiones de los tipos en blanco en cada zona iniciada? Se rellenarán solo esas celdas con cero.',
        )
    )
        return;
    const indexes = sano
        ? zones.map((_, i) => i).filter((i) => i < zones.length - 1 || get('otraZona').trim())
        : diagnostico.filas.map((f) => f.i);
    for (const i of indexes)
        for (let j = 0; j < 4; j++) {
            let k = celda(i, j);
            if (get(k) === '') $(k).value = S[k] = '0';
        }
    $('EX05').checked = S.EX05 = false;
    refresh();
    save();
}
function assess() {
    let m = analizarExploracion(S),
        total = m.total;
    const day = get('EX02') || get('date');
    if (get('EX02') && (!get('date') || get('EX02') > get('date'))) {
        m.motivo = 'Revisa la fecha de exploración y la fecha de visita.';
        total = null;
    }
    S.score = total;
    const visible = get('EX01') !== 'No realizada';
    showIf('matrixPanel', visible);
    if (conjunta) showIf('focalZone', get('EX01') === 'Focal');
    showIf('collision', m.coincidencias.length);
    $('EX05').disabled = get('EX01') !== 'Completa';
    for (let i = 0; i < zones.length; i++) {
        $('reg' + i).classList.toggle(
            'filled',
            m.filas.some((f) => f.i === i),
        );
        for (let j = 0; j < 4; j++)
            $(celda(i, j)).setAttribute('aria-invalid', String(m.errores.includes(celda(i, j))));
    }
    m.totales.forEach((t, j) =>
        set('total' + j, m.errores.length || !m.filas.some((f) => f.valores[j] !== '') ? '—' : String(t)),
    );
    const partial = m.subtotal === null ? 'Sin recuento válido' : 'Subtotal provisional · ' + m.subtotal;
    const label = total === null ? partial : 'IHS4 · ' + total + ' · ' + m.grado;
    set(
        'matrixSummary',
        '<b>' +
            label +
            '</b><span>' +
            m.filas.length +
            ' zonas con datos</span><span>' +
            m.totales[0] +
            ' + 2 × ' +
            m.totales[1] +
            ' + 4 × ' +
            m.totales[3] +
            '</span>',
    );
    set('badgeEX', visible ? label : 'No realizada');
    const previo = S.history && day <= get('date') ? comparar(total, day, { fecha: S.prior, valor: 12 }) : null;
    set(
        'ih',
        total === null
            ? '<b>Sin IHS4 definitivo</b>' + esc(m.motivo)
            : '<b>' +
                  label +
                  '</b> ' +
                  (previo
                      ? 'Frente a 12 el 18/11/2026 · ' +
                        previo.diferencia +
                        ' puntos · reducción ' +
                        pct(previo.porcentaje)
                      : 'Sin comparación anterior válida.'),
    );
    if (S.history) {
        const delta =
            day <= get('date') &&
            get('AC07') &&
            $('AC08').checked &&
            get('L1state') === 'Actual' &&
            get('L1start') === '2026-09-02' &&
            !get('L1end') &&
            !S.L1changed
                ? comparar(total, day, { fecha: '2026-09-02', valor: 20 })
                : null;
        set(
            'response',
            delta
                ? '<b>IHS4-55 · ' +
                      (delta.respuesta ? 'Sí' : 'No') +
                      '</b><span>Reducción desde basal · ' +
                      pct(delta.porcentaje) +
                      '</span><span>' +
                      delta.dias +
                      ' días desde el basal</span>'
                : 'No evaluable sin basal confirmado de la misma línea, fecha válida e IHS4 actual.',
        );
    }
}
function pct(n) {
    return n.toLocaleString('es-ES', { maximumFractionDigits: 2 }) + ' %';
}
function symptoms() {
    return block(
        'HS',
        'Síntomas de HS · últimos 7 días',
        'pulse',
        note(
            'Serie de demostración. Cuatro intensidades independientes de 0 a 10. Pendiente de confirmar la edición española y el uso electrónico de HSSQ.',
        ) +
            grid(
                dt('HS03', 'Fecha de respuesta') + sel('HS01', 'Estado de recogida', 'Nuevo|Parcial|No realizado'),
            ) +
            '<div>' +
            ['Dolor cutáneo', 'Prurito', 'Olor percibido', 'Cantidad de supuración']
                .map(
                    (t, i) =>
                        '<div class="drow"><b class="label">' +
                        t +
                        '</b><div class="nrs" role="radiogroup" aria-label="' +
                        t +
                        '">' +
                        Array.from(
                            { length: 11 },
                            (_, n) =>
                                '<label><input type="radio" name="sym' +
                                i +
                                '" data-k="sym' +
                                i +
                                '" value="' +
                                n +
                                '" ' +
                                (v('sym' + i) === String(n) ? 'checked' : '') +
                                '>' +
                                n +
                                '</label>',
                        ).join('') +
                        but('Borrar', 'clear:' + i, 'link') +
                        '</div></div>',
                )
                .join('') +
            '</div><p id="symTotal" class="sub"></p>',
        '0/4 respuestas',
    );
}
function clearSym(i) {
    delete S['sym' + i];
    root.querySelectorAll('input[name=sym' + i + ']').forEach((e) => (e.checked = false));
    refresh();
}
function dlqi() {
    let q = DLQI_QUESTIONS;
    return block(
        'DL',
        'Calidad de vida · DLQI',
        'heart',
        note('Últimos 7 días · Cuestionario común de demostración. Uso clínico pendiente de autorización.') +
            dt('DL02', 'Fecha de respuesta') +
            '<div>' +
            q
                .map(
                    (t, i) =>
                        '<div class="drow"><label for="q' +
                        i +
                        '">' +
                        (i + 1) +
                        '. ' +
                        t +
                        '</label><div class="nx-campo"><select class="nx-campo__control" data-k="q' +
                        i +
                        '" id="q' +
                        i +
                        '">' +
                        opt(
                            i === 6 ? dlqiOptionsFor(i) : dlqiOptionsFor(i).map((o) => o.value + ' · ' + o.text),
                            v('q' + i),
                            'Sin responder',
                        ) +
                        '</select></div></div>' +
                        (i === 6
                            ? when(
                                  'qDetail',
                                  sel(
                                      'qExtra',
                                      '7 · Grado de repercusión',
                                      DLQI_Q7_DETAIL_OPTIONS.map((o) => o.value + ' · ' + o.text),
                                  ),
                              )
                            : ''),
                )
                .join('') +
            '</div><div class="stat" id="dlresult" role="status"></div>' +
            when('dreason', f('DL17', 'Motivo si queda incompleto · no sustituye la respuesta')),
        '0/10 · pendiente',
    );
}
function ecoItem(i) {
    return box(
        '<div class="between"><b>Estudio y hallazgo</b>' +
            removeBtn('eco', i) +
            '</div>' +
            grid(
                f(i + 'study', 'Referencia del estudio') +
                    sel(i + 'm', 'Motivo', 'Diagnóstico|Seguimiento|Cirugía|Otro') +
                    dt(i + 'a', 'Solicitud') +
                    dt(i + 'b', 'Realización') +
                    f(i + 'c', 'Centro') +
                    sel(i + 'cob', 'Cobertura', 'Focal|Completa|No consta') +
                    sel(i + 't', 'Técnica', 'Modo B|Doppler|Otra') +
                    nu(i + 'mhz', 'Frecuencia · MHz', 'step="any"') +
                    sel(i + 'z', 'Región y lado', zones) +
                    sel(i + 'hall', 'Hallazgo', 'Nódulo|Colección|Túnel|Otro|Sin hallazgos') +
                    nu(i + 'n', 'Cantidad') +
                    f(i + 'ext', 'Extensión'),
            ) +
            fold(
                'Medidas, actividad y evolución',
                grid(
                    ['Longitud', 'Anchura', 'Espesor', 'Profundidad']
                        .map((t, j) => nu(i + 'm' + j, t + ' · mm', 'step="any"'))
                        .join('') +
                        sel(i + 'dop', 'Doppler', 'Presente|Ausente|Sin valorar') +
                        sel(i + 'fib', 'Fibrosis', 'Presente|Ausente|Sin valorar') +
                        f(i + 'prev', 'Estudio anterior y fecha') +
                        sel(i + 'evol', 'Evolución', 'Mejor|Estable|Peor|Indeterminada') +
                        sel(i + 'plan', 'Implicación quirúrgica', 'Sin cambios|Modifica plan|Revisar') +
                        f(i + 'ref', 'Informe · referencia local'),
                ),
            ),
    );
}
function eco() {
    return block(
        'EC',
        'Ecografía',
        'pulse',
        sel('EC01', 'Estado del estudio', 'No indicada|Solicitada|Realizada|Informada|Desconocida') +
            when(
                'ecoBox',
                note(
                    'Añade una entrada por hallazgo. Repite la referencia si pertenece al mismo estudio. El mapa es común y los recuentos se mantienen separados del IHS4 clínico.',
                ) +
                    '<div class="stack" id="listeco"></div>' +
                    addBtn('eco', 'Añadir estudio o hallazgo'),
            ),
        'Sin escalas ecográficas',
    );
}
const txGroups = () => 'Tópico|Antibiótico|Biológico|Otro';
function txItem(i) {
    let prior = S.history && i === 'L1';
    return box(
        '<div class="between"><b>' +
            (prior ? 'Línea recuperada · Biológico A · demo' : 'Línea ' + i) +
            '</b>' +
            (prior ? '<span class="tag">Desde el 02/09/2026</span>' : removeBtn('tx', i)) +
            '</div>' +
            grid(
                sel(i + 'state', 'Situación', 'Previo|Actual|Propuesto|Solicitado|Suspendido') +
                    sel(i + 'group', 'Familia', txGroups()) +
                    f(i + 'drug', 'Medicamento', 'text', prior ? 'readonly' : 'placeholder="Nombre ficticio"'),
            ) +
            grid(
                f(i + 'act', 'Principio activo') +
                    f(i + 'pres', 'Presentación') +
                    f(i + 'cn', 'Código nacional') +
                    f(i + 'brand', 'Marca solicitada'),
            ) +
            grid(
                f(i + 'dose', 'Dosis') +
                    f(i + 'unit', 'Unidad') +
                    sel(i + 'route', 'Vía', 'SC|IV|Oral|IM|Otra') +
                    f(i + 'freq', 'Pauta') +
                    sel(i + 'ind', 'Inducción', 'Sí|No'),
                'sm',
            ) +
            when(i + 'other', f(i + 'route2', 'Especificar vía')) +
            when(i + 'indbox', f(i + 'scheme', 'Inducción · dosis y calendario por fase')) +
            grid(
                dt(i + 'start', 'Inicio efectivo', prior ? 'readonly' : '') +
                    dt(i + 'end', 'Fin documentado') +
                    f(i + 'duration', 'Duración y unidad') +
                    sel(i + 'why', 'Motivo de fin', 'Ineficacia|Pérdida de respuesta|Tolerancia|Otro'),
            ) +
            grid(
                sel(i + 'dec', 'Decisión de hoy', 'Iniciar|Continuar|Ajustar|Cambiar|Añadir|Suspender') +
                    f(i + 'reason', 'Motivo de la decisión') +
                    f(i + 'response', 'Respuesta documentada') +
                    sel(i + 'adh', 'Adherencia', 'Completa|Parcial|Nula|Desconocida'),
            ) +
            when(
                i + 'change',
                note(
                    'Mantén esta línea y añade la nueva por separado. La fecha real de fin solo se registra cuando conste.',
                ),
            ) +
            check(i + 'verified', 'He revisado el medicamento y los datos de esta línea') +
            when(
                i + 'notice',
                '<p class="alert">La identificación ha cambiado. Revisa los datos dependientes antes de utilizar esta línea.</p>',
            ) +
            fold(
                'Tolerancia y nota excepcional',
                sel(i + 'ea', 'Acontecimiento adverso', 'Sí|No|Sin evaluar') +
                    when(
                        i + 'eabox',
                        grid(
                            f(i + 'ead', 'Descripción') +
                                dt(i + 'eadate', 'Fecha del evento') +
                                f(i + 'eaact', 'Actuación'),
                        ),
                    ) +
                    f(i + 'note', 'Preparados, combinaciones o pautas especiales · opcional', 'area') +
                    note('La nota no se incluye automáticamente en la solicitud.'),
            ),
    );
}
function meds() {
    return block(
        'TX',
        fu ? 'Tratamientos y decisiones de hoy' : 'Tratamientos previos y plan terapéutico',
        'drug',
        sel('TX01', 'Revisión de medicación', 'Revisada|Parcial|No disponible') +
            note(
                'Una línea por medicamento. Los previos son los que traía al llegar al servicio. Diferencia propuesta, petición e inicio real. En esta demostración la identificación es manual y no completa dosis ni vía.',
            ) +
            '<div class="stack" id="listtx"></div>' +
            addBtn('tx', 'Añadir medicamento') +
            '<div class="sub" id="txstatus"></div>',
        fu ? 'Revisar vigentes' : 'Una línea por medicamento',
    );
}
function labItem(i) {
    return box(
        grid(
            f(i + 'test', 'Determinación') +
                f(i + 'value', 'Resultado') +
                f(i + 'unit', 'Unidad') +
                dt(i + 'date', 'Fecha'),
        ) + removeBtn('labs', i),
    );
}
function vacItem(i) {
    return box(
        grid(
            f(i + 'vac', 'Vacuna y dosis') +
                sel(i + 'status', 'Estado', 'Pendiente|Administrada|No consta') +
                dt(i + 'day', 'Fecha'),
        ) + removeBtn('vacc', i),
    );
}
function pre() {
    let status = 'No solicitada|Solicitada|Realizada|No consta';
    return block(
        'PB',
        'Analítica y estudio prebiológico',
        'book',
        sel('PB01', 'Necesidad de estudio', 'Sí|No|En revisión') +
            fold(
                'Analítica y resultados',
                grid(
                    sel('PB02', 'Solicitud', status) +
                        dt('PB02d', 'Fecha de solicitud') +
                        sel('PB03', 'Extracción', 'Pendiente|Realizada|No consta') +
                        dt('PB03d', 'Fecha de extracción'),
                ) +
                    '<div id="listlabs" class="stack"></div>' +
                    addBtn('labs', 'Añadir determinación'),
            ) +
            fold(
                'Medicina Preventiva y cribados',
                grid(
                    sel('PB07', 'Solicitud a Preventiva', status) +
                        dt('PB07d', 'Fecha de petición') +
                        sel('PB08', 'Revisión en Preventiva', 'Pendiente|Realizada|No consta') +
                        dt('PB08d', 'Fecha de revisión'),
                ) +
                    ['Mantoux', 'IGRA', 'VHB · marcador', 'VHC', 'VIH']
                        .map((t, j) => grid(f('test' + j, t + ' · resultado') + dt('testd' + j, 'Fecha')))
                        .join(''),
            ) +
            fold(
                'Vacunación',
                grid(
                    sel('PB13', 'Revisión vacunal', 'Pendiente|Realizada|No consta') +
                        dt('PB13d', 'Fecha de revisión') +
                        f('PB15', 'Pauta VHB · estado'),
                ) +
                    '<div id="listvacc" class="stack"></div>' +
                    addBtn('vacc', 'Añadir vacuna o dosis'),
            ) +
            fold(
                'Autorización clínica e incidencias',
                grid(
                    sel('PB16', 'Autorización de inicio', 'Pendiente|Autorizada|No autorizada') +
                        f('PB16a', 'Responsable') +
                        dt('PB16d', 'Fecha'),
                ) +
                    f('PB17', 'Incidencia y siguiente acción') +
                    note(
                        'No se deduce una autorización de inicio ni una validación de Farmacia a partir de las pruebas.',
                    ),
            ),
        'Revisar por prueba',
    );
}
function cxItem(i) {
    return box(
        '<div class="between"><b>Intervención ' +
            i +
            '</b>' +
            removeBtn('cx', i) +
            '</div>' +
            grid(
                sel(i + 'zone', 'Zona y lado', zones) +
                    f(i + 'service', 'Servicio destinatario') +
                    f(i + 'priority', 'Prioridad') +
                    f(i + 'plan', 'Técnica prevista') +
                    sel(i + 'accept', 'Aceptación', 'Aceptada|Rechazada|Pendiente') +
                    f(i + 'wait', 'Lista de espera · estado y fecha') +
                    f(i + 'schedule', 'Programación · estado y fecha') +
                    sel(i + 'done', 'Realizada', 'Sí|No|Pendiente|No consta'),
            ) +
            when(
                i + 'real',
                grid(
                    dt(i + 'date', 'Fecha real') +
                        sel(i + 'where', 'Lugar', 'Consulta|Cirugía menor|Quirófano|Externo') +
                        sel(i + 'team', 'Equipo', 'Dermatología|Cirugía|Conjunto|Otro') +
                        f(i + 'proc', 'Técnica aplicada') +
                        f(i + 'res', 'Resultado y fecha') +
                        f(i + 'comp', 'Complicaciones') +
                        f(i + 'care', 'Curas · plan y responsable') +
                        f(i + 'dis', 'Alta quirúrgica y fecha'),
                ),
            ) +
            fold(
                'Retorno',
                grid(
                    f(i + 'dest', 'Destino') +
                        f(i + 'who', 'Responsable de citar') +
                        f(i + 'check', 'Responsable de comprobar') +
                        f(i + 'next', 'Plazo previsto') +
                        sel(i + 'status', 'Retorno', 'Pendiente|Realizado|No acudió|Reprogramado') +
                        dt(i + 'return', 'Fecha efectiva'),
                ),
            ),
    );
}
function cx() {
    return block(
        'CX',
        'Cirugía y derivación a consulta conjunta',
        'person',
        grid(sel('CX01') + sel('CX02', '', 'Indicada|No indicada|Diferida|No evaluada')) +
            '<div id="listcx" class="stack"></div>' +
            addBtn('cx', 'Añadir intervención') +
            fold(
                'Proponer valoración conjunta',
                grid(
                    sel('MD01', '', 'Recidiva|Complejidad|Valoración quirúrgica|Otro') +
                        f('MD02') +
                        sel('MD03', '', 'Propuesta|Solicitada|Citada|Atendida|Cancelada'),
                ) +
                    note(
                        'Con una derivación solicitada o citada, abre un encuentro independiente. El borrador actual se conserva aquí. Cada pestaña tiene su propio turno de prueba.',
                    ) +
                    but('Abrir multidisciplinar HS en otra pestaña', 'derivar'),
            ) +
            fold(
                'Comité de HS · referencia si consta',
                grid(f('MD16', 'Motivo, referencia y fecha') + f('MD17') + f('MD18', 'Acuerdo y fecha')),
            ),
        'Si procede',
    );
}
function taskItem(i) {
    return box(
        grid(
            f(i + 'task', 'Acción') +
                f(i + 'who', 'Responsable') +
                f(i + 'due', 'Fecha o plazo') +
                sel(i + 'state', 'Estado', 'Pendiente|En curso|Resuelta|Cancelada'),
        ) + removeBtn('tasks', i),
    );
}
function plan() {
    return block(
        'PL',
        'Plan y próxima revisión',
        'check',
        chips('plan', 'Plan asistencial', 'Tratamiento|Educación|Pruebas|Derivación|Revisión|Alta') +
            grid(
                sel('PL06', 'Continuidad', 'Revisión|Derivación|Alta|Pendiente') +
                    sel('timing', 'Próxima revisión', 'Plazo recomendado|Cita confirmada|Por concretar') +
                    f('PL08', 'Servicio y tipo de consulta'),
            ) +
            when('appt', dt('PL07', 'Cita confirmada')) +
            when('term', f('PL07term', 'Plazo y unidad')) +
            when('discharge', f('PL09', 'Circuito y criterio de alta')) +
            '<div id="listtasks" class="stack"></div>' +
            addBtn('tasks', 'Añadir acción pendiente') +
            fold('Observaciones', f('PL10', 'Comentario excepcional', 'area')),
        'Responsables y plazos',
    );
}
function dl() {
    return dlqiResult((k) => {
        if (k === 'extra_dlqi_q7_main') return get('q6');
        if (k === 'extra_dlqi_q7_detail') return get('qExtra').slice(0, 1);
        let t = get('q' + (+k.slice(6) - 1));
        return t.split(' · ')[0];
    });
}
function pharmacy() {
    return block(
        'FH',
        'Solicitud a Farmacia · D19',
        'doc',
        sel('FH01', '¿Se requiere solicitud?', 'Sí|No|Por decidir') +
            when(
                'fhBody',
                note(
                    'Revisión local de la petición. El nombre se comprueba aquí y no se incluye en el texto de salida.',
                ) +
                    '<div class="nx-campo"><label class="nx-campo__etiqueta" for="FH03">Línea que se solicita</label><select class="nx-campo__control" data-k="FH03" id="FH03"></select></div><div id="fhline" class="stat"></div>' +
                    grid(
                        f('FH04', 'Justificación clínica', 'area') +
                            sel('FH05', 'Analítica completa de menos de 3 meses', 'Sí|No') +
                            sel('FH06', 'Vacunación completa o revisada', 'Sí|No|Pendiente'),
                    ) +
                    '<div class="group"><b class="label">Condicionantes de la petición · confirmar de forma expresa</b>' +
                    note(
                        'Las marcas son específicas de esta solicitud. Se destacan los antecedentes positivos para que los revises.',
                    ) +
                    '<div class="chips">' +
                    flagIds
                        .map(
                            (k) =>
                                '<label class="chip"><input type="checkbox" data-k="flag' +
                                k +
                                '" id="flag' +
                                k +
                                '" ' +
                                (v('flag' + k) ? 'checked' : '') +
                                '>' +
                                name(k) +
                                '<span id="flagHint' +
                                k +
                                '"></span></label>',
                        )
                        .join('') +
                    '</div></div>' +
                    fold(
                        'Tratamientos previos que constarán en la solicitud',
                        check('FH08', 'Fallo terapéutico previo con doxiciclina o clindamicina') +
                            check('FH09', 'Fallo terapéutico previo con rifampicina + clindamicina') +
                            check('FH10', 'Otros antibióticos previos') +
                            when('otherab', f('FH11')) +
                            check('FH12', 'Adalimumab previo') +
                            when('ada', grid(f('FH13') + f('FH14'))) +
                            check('FH15', 'Otros biológicos previos') +
                            when('otherbio', f('FH16')),
                    ) +
                    but('Revisar contenido de la solicitud', 'd19', 'btn primary'),
            ) +
            note(
                'Sin envío ni devolución de Farmacia en la demostración. Los requisitos de D19 afectan solo a esta solicitud.',
            ),
        'Sin envío',
    );
}
function openFH() {
    go('FH');
    $('FH01').focus({ preventScroll: true });
}
function previewFH() {
    let i = get('FH03'),
        needed = [],
        out = [];
    function add(t, val, req = false) {
        if (!String(val ?? '').trim()) {
            if (req) needed.push(t);
            return;
        }
        out.push('<div class="drow"><b>' + t + '</b><span>' + esc(val) + '</span></div>');
    }
    if (get('HI03') === 'Descartada' || !get('HI03')) needed.push('Revisar la situación diagnóstica');
    if (!get('nm').trim()) needed.push('Nombre y apellidos · comprobación local');
    add('CIP', patient(), true);
    add('Patología', 'Hidradenitis supurativa' + ' · ' + 'SES_HS', true);
    if (!i || !$(i + 'verified')?.checked) {
        needed.push('Línea solicitada revisada');
        i = '';
    }
    for (let [k, t] of [
        ['brand', 'Marca comercial'],
        ['dose', 'Dosis solicitada'],
        ['route', 'Vía'],
        ['freq', 'Pauta'],
        ['ind', 'Inducción'],
    ]) {
        let value = i ? get(i + k) : '';
        if (k === 'dose' && value) value = (value + ' ' + get(i + 'unit')).trim();
        if (k === 'route' && value === 'Otra') {
            if (!get(i + 'route2').trim()) needed.push('Detalle de otra vía');
            else value += ' · ' + get(i + 'route2');
        }
        add(t, value, true);
    }
    add('Justificación', get('FH04'), true);
    add('Analítica completa de menos de 3 meses', get('FH05'), true);
    add('Vacunación completa o revisada', get('FH06'), true);
    let cond = flagIds.filter((k) => $('flag' + k).checked);
    add('Condicionantes', cond.map(name).join(', '), true);
    if (flagIds.some((k) => get(k) === 'Sí' && !cond.includes(k)))
        needed.push('Revisar discrepancia con antecedentes positivos');
    add('IMC', get('imc'));
    add('Tabaco', get('HA01'));
    if (get('HA01') === 'Activo') add('Paquetes-año', get('HA05'));
    add('Otros antecedentes', get('CO31'));
    {
        add('IHS4', S.score);
        if (get('EX01') !== 'No realizada') add('Hurley clásico', get('EX07'));
        add('Tiempo de evolución', get('HI09'));
        if (get('EX01') !== 'No realizada' && get('EX01'))
            add(
                'Localización',
                analizarExploracion(S)
                    .filas.filter((f) => f.valores.some((x) => Number(x) > 0))
                    .map((f) => zones[f.i] + (f.i === zones.length - 1 ? ' · ' + get('otraZona') : ''))
                    .join(', '),
            );
        for (let k of ['FH08', 'FH09', 'FH10', 'FH12', 'FH15'])
            if ($(k).checked) {
                add(
                    k === 'FH08'
                        ? 'Fallo doxiciclina o clindamicina'
                        : k === 'FH09'
                          ? 'Fallo rifampicina + clindamicina'
                          : name(k),
                    'Sí',
                );
                for (let c of { FH10: ['FH11'], FH12: ['FH13', 'FH14'], FH15: ['FH16'] }[k] || [])
                    add(name(c), get(c));
            }
    }

    show(
        'Solicitud a Farmacia · revisión local',
        (needed.length
            ? '<div class="alert">Pendiente de revisar · ' + needed.join(' · ') + '</div>'
            : '<b class="good">Controles de revisión completos</b>') +
            '<p>Vista orientativa sin envío, copia ni validación farmacéutica.</p><div>' +
            out.join('') +
            '</div>' +
            but('Volver a la solicitud', 'fh'),
    );
}
const makers = { eco: ecoItem, tx: txItem, cx: cxItem, labs: labItem, vacc: vacItem, tasks: taskItem };
function rows(k) {
    let div = $('list' + k);
    if (!div) return;
    div.innerHTML = S[k].map((i) => makers[k](i)).join('');
}
function add(k) {
    let id = 'e' + ++seq + '_';
    S[k].push(id);
    $('list' + k).insertAdjacentHTML('beforeend', makers[k](id));
    refresh();
    $('list' + k).lastElementChild.scrollIntoView({ block: 'nearest' });
}
function removeItem(k, id) {
    if (!confirm('¿Quitar esta entrada del ejemplo?')) return;
    S[k] = S[k].filter((j) => id !== j);
    for (let key of Object.keys(S)) if (key.startsWith(id)) delete S[key];
    if (S.FH03 === id) S.FH03 = '';
    rows(k);
    refresh();
}
function showIf(k, yes) {
    if ($(k)) $(k).hidden = !yes;
}
function set(k, t) {
    if ($(k)) $(k).innerHTML = t;
}
function refresh() {
    let b = get('birth'),
        d = get('date'),
        age = b && d && b <= d ? +d.slice(0, 4) - +b.slice(0, 4) - (d.slice(5) < b.slice(5) ? 1 : 0) : null;
    set('age', age === null ? '' : age + ' años en la visita');
    if ($('precision')) $('precision').disabled = !!b;
    showIf('family', get('HI10') === 'Sí');
    showIf('smoking', ['Activo', 'Exfumador'].includes(get('HA01')));
    showIf('alcohol', get('HA06') === 'Sí');
    showIf('diab', get('CO01') === 'Sí');
    showIf('allergic', ['Alergia', 'Intolerancia'].includes(get('CO32')));
    let w = +get('HA11'),
        h = +get('HA12');
    $('imc').value = w > 0 && h > 0 ? (w / (h / 100) ** 2).toFixed(2) : '';
    {
        assess();
        let n = [0, 1, 2, 3].filter((i) => radio('sym' + i) !== '').length;
        set('badgeHS', n + '/4 respuestas');
        set('symTotal', n + '/4 respuestas · sin puntuación agregada');
        showIf('lim', get('EX09') === 'Sí');
        showIf('ecoBox', ['Solicitada', 'Realizada', 'Informada'].includes(get('EC01')));
        for (let i of S.cx) showIf(i + 'real', get(i + 'done') === 'Sí');
        for (let [k, j] of [
            ['otherab', 'FH10'],
            ['ada', 'FH12'],
            ['otherbio', 'FH15'],
        ])
            showIf(k, $(j)?.checked);
    }

    showIf('qDetail', get('q6') === 'No');
    let r = dl(),
        done = r.answered === 10;
    showIf('dreason', !done);
    set('badgeDL', r.answered + '/10 · ' + (done ? r.total + ' puntos' : 'pendiente'));
    set(
        'dlresult',
        done
            ? '<b>' + r.total + '/30</b> 10/10 respuestas · suma de demostración'
            : '<b>' + r.answered + '/10</b> Sin total hasta completar las diez respuestas.',
    );
    set('progress', 'DLQI ' + r.answered + '/10 · ' + (done ? 'Revisar visita' : 'Borrador'));
    if (!conjunta) {
        let lookup = $('FH03'),
            selected = v('FH03'),
            lines = S.tx.filter(
                (i) => ['Solicitado', 'Propuesto'].includes(get(i + 'state')) && get(i + 'drug').trim(),
            );
        lookup.innerHTML =
            '<option value="">Selecciona una línea propuesta o solicitada</option>' +
            lines
                .map(
                    (i) =>
                        '<option value="' +
                        i +
                        '" ' +
                        (i === selected ? 'selected' : '') +
                        '>' +
                        esc(get(i + 'drug')) +
                        ' · ' +
                        esc(get(i + 'state')) +
                        '</option>',
                )
                .join('');
        if (!lookup.value) S.FH03 = '';
        let line = lookup.value;
        set(
            'fhline',
            line
                ? esc(
                      ['brand', 'dose', 'unit', 'route', 'freq', 'ind']
                          .map((k) => get(line + k))
                          .filter(Boolean)
                          .join(' · ') || 'Sin datos de la solicitud',
                  )
                : 'Añade o revisa una línea en Tratamientos.' + but('Ir a tratamiento', 'tx', 'link'),
        );
    }
    for (let i of S.tx) {
        showIf(i + 'other', get(i + 'route') === 'Otra');
        showIf(i + 'indbox', get(i + 'ind') === 'Sí');
        showIf(i + 'eabox', get(i + 'ea') === 'Sí');
        showIf(i + 'change', get(i + 'dec') === 'Cambiar');
        showIf(i + 'notice', S[i + 'changed'] && !$(i + 'verified').checked);
    }
    set('txstatus', S.tx.length + ' líneas en esta visita · Los cambios del borrador no sustituyen el histórico.');
    if (conjunta) {
        conjunta.estado();
        return;
    }
    showIf('fhBody', get('FH01') === 'Sí');
    set('badgeFH', get('FH01') || 'Sin envío');
    for (let k of flagIds) set('flagHint' + k, get(k) === 'Sí' ? ' · antecedente' : '');
    showIf('appt', get('timing') === 'Cita confirmada');
    showIf('term', get('timing') === 'Plazo recomendado');
    showIf('discharge', get('PL06') === 'Alta');
}
function update(e) {
    let el = e.target,
        k = el.dataset.k;
    if (!k) return;
    if (
        conjunta &&
        el.closest('[id^="mc"]') &&
        (el.type === 'checkbox' || el.tagName === 'SELECT') &&
        e.type === 'input'
    )
        return;
    if (conjunta && k === 'presence' && S.presence && S.presence !== el.value) {
        if (
            !confirm(
                '¿Cambiar el tipo de registro? Se descartarán las valoraciones, el plan y las respuestas del borrador actual.',
            )
        ) {
            el.value = S.presence;
            return;
        }
        const c = ctx,
            guardar = save,
            session = S.session || '',
            presence = el.value;
        const origen = S.enlace
            ? {
                  enlace: S.enlace,
                  derFecha: S.derFecha,
                  derEstado: S.derEstado,
                  derMotivo: S.derMotivo,
                  derServicio: S.derServicio,
              }
            : {};
        limpiarHS();
        montarHS(c, guardar);
        Object.assign(S, origen);
        S.session = session;
        S.presence = presence;
        conjunta.repintar();
        guardar();
        return;
    }
    S[k] = el.type === 'checkbox' ? el.checked : el.value;
    if (k.startsWith('CO') && $('revco') && k !== 'revco') {
        S.revco = false;
        $('revco').checked = false;
    }
    if (k === 'q6' && el.value !== 'No') {
        S.qExtra = '';
        $('qExtra').value = '';
    }
    if (k.startsWith('flag') && el.checked) {
        for (let j of flagIds)
            if ((k === 'flagFH07' && j !== 'FH07') || (k !== 'flagFH07' && j === 'FH07')) {
                S['flag' + j] = false;
                $('flag' + j).checked = false;
            }
    }
    if (k === 'EX01' || k === 'otraZona' || k.startsWith('zona_')) {
        S.EX05 = false;
        $('EX05').checked = false;
    }
    if (k === 'zonaDano') mostrarDano();
    if (k.startsWith('zona_')) {
        $('distintas').checked = S.distintas = false;
    }
    if (k === 'AC07') {
        S.AC08 = false;
        $('AC08').checked = false;
    }
    for (let i of S.tx)
        if (
            k.startsWith(i) &&
            [
                'drug',
                'pres',
                'brand',
                'act',
                'cn',
                'route',
                'freq',
                'dose',
                'ind',
                'unit',
                'route2',
                'scheme',
                'state',
            ].includes(k.slice(i.length))
        ) {
            if (['drug', 'pres', 'brand', 'act', 'cn'].includes(k.slice(i.length))) S[i + 'changed'] = true;
            S[i + 'verified'] = false;
            $(i + 'verified').checked = false;
        }
    if (
        ['CO01', 'CO05', 'CO06', 'CO07', 'CO23', 'CO24', 'CO25', 'CO26', 'CO27', 'CO28', 'CO29'].includes(k) &&
        el.value === 'Sí'
    ) {
        S.flagFH07 = false;
        if ($('flagFH07')) $('flagFH07').checked = false;
    }
    if (conjunta && el.closest('[id^="mc"]')) conjunta.actualizar(el);
    refresh();
    save();
}

function review() {
    let r = dl(),
        msgs = [];
    if (!get('nm').trim() || !get('date') || !get('HI03'))
        msgs.push('Revisar identificación, fecha o situación diagnóstica.');
    if ((get('birth') && get('birth') > get('date')) || (get('birth') && get('precision')))
        msgs.push('Comprobar fecha y precisión del nacimiento.');
    if (r.answered !== 10)
        msgs.push('DLQI incompleto · ' + r.answered + '/10. El cierre ordinario queda bloqueado.');
    if (get('HS01') === 'No realizado' && [0, 1, 2, 3].some((i) => radio('sym' + i)))
        msgs.push('Hay síntomas registrados y la recogida figura como no realizada.');
    if (S.tx.some((i) => !$(i + 'verified').checked)) msgs.push('Hay líneas de tratamiento sin revisar.');
    if (S.tx.some((i) => get(i + 'end') && get(i + 'start') > get(i + 'end')))
        msgs.push('Revisar la cronología de los tratamientos.');
    if (get('EX01') === 'Completa' && S.score == null) msgs.push('IHS4 no evaluable. Comprobar la exploración.');
    if (get('EX01') === 'No realizada' && (get('EX07') || get('EX08')))
        msgs.push('Hay una clasificación de Hurley sin exploración actual.');
    if (!get('PL06')) msgs.push('Revisar continuidad dermatológica.');
    show(
        'Revisión de la visita',
        '<b>' +
            patient() +
            ' · ' +
            'Hidradenitis supurativa' +
            '</b>' +
            (msgs.length
                ? '<div class="alert"><ul>' + msgs.map((t) => '<li>' + t + '</li>').join('') + '</ul></div>'
                : '<p class="good">Sin avisos en las comprobaciones simuladas.</p>') +
            (r.answered !== 10 ? but('Completar DLQI', 'dl') : '') +
            note(
                'La solicitud pendiente se revisa por separado. Esta propuesta no guarda, finaliza ni exporta una visita clínica.',
            ),
    );
}

// El propietario de la sesión es el turno de Dermatología. No hay una segunda copia persistente.
function inicial(c) {
    const previa = ['seguimiento', 'multidisciplinar'].includes(c.visit) && c.patient === 'DEMO-HS-001';
    return {
        history: previa,
        ...(c.visit === 'multidisciplinar' ? inicioConjunta() : {}),
        prior: previa ? '2026-11-18' : '',
        tx: previa ? ['L1'] : [],
        cx: [],
        eco: [],
        tasks: [],
        labs: [],
        vacc: [],
        ...(previa
            ? {
                  HA12: '168',
                  HA01: 'Nunca',
                  CO02: 'Sí',
                  HI01: 'Primaria',
                  HI05: '2019',
                  HI07: '2021',
                  HI10: 'Desconocido',
                  L1drug: 'Biológico A · demo',
                  L1state: 'Actual',
                  L1group: 'Biológico',
                  L1start: '2026-09-02',
              }
            : {}),
    };
}
const estilo = document.createElement('link');
estilo.rel = 'stylesheet';
estilo.href = new URL('./hs_visitas.css', import.meta.url).href;
const panel = document.createElement('div');
panel.id = 'view';
root.append(estilo, panel);
export function limpiarHS() {
    if ($('dialog')?.open) closeD();
    conjunta = null;
    panel.replaceChildren();
    ctx = null;
    S = null;
    host.hidden = true;
    seq = 0;
}
export function controlarHS(bloqueado) {
    host.inert = bloqueado;
    if (S && bloqueado && $('dialog')?.open) closeD();
}
export function sincronizarHS() {
    if (S && !host.hidden) refresh();
}
export function datosHS(c) {
    if (!S || c.patient !== S.cip || c.visit !== S.visit)
        throw new Error('El borrador HS no coincide con el acto.');
    return {
        version: 1,
        turno: { ...c.turn },
        cabecera: {
            nombre: c.patientName,
            sexo: c.patientSex,
            nacimiento: c.birthDate,
            fecha: get('date'),
            secundario: document.getElementById('secondaryDx').value,
            estado: get('HI03'),
        },
        datos: S,
    };
}
export function restaurarHS(c, saved) {
    if (
        !saved ||
        saved.version !== 1 ||
        saved.turno?.profesional !== c.turn.profesional ||
        saved.turno?.libro !== c.turn.libro
    )
        return false;
    const a = saved.datos,
        h = saved.cabecera;
    if (
        !a ||
        !h ||
        !/^DEMO-[A-Z0-9-]{3,24}$/.test(a.cip) ||
        !['primera', 'seguimiento', 'multidisciplinar'].includes(a.visit) ||
        (a.visit === 'multidisciplinar' ? !validaConjunta(a) : a.mVersion !== undefined) ||
        a.patologia !== 'hs' ||
        typeof a.acto !== 'string' ||
        !/^HS-[a-z0-9-]+$/.test(a.acto)
    )
        return false;
    if (
        !['nombre', 'sexo', 'nacimiento', 'fecha', 'secundario', 'estado'].every((k) => typeof h[k] === 'string') ||
        (h.fecha && !diaValido(h.fecha)) ||
        (h.nacimiento && !diaValido(h.nacimiento))
    )
        return false;
    const historial = a.cip === 'DEMO-HS-001' && ['seguimiento', 'multidisciplinar'].includes(a.visit);
    if (a.history !== historial || a.prior !== (historial ? '2026-11-18' : '')) return false;
    const vistos = new Set();
    for (const k of Object.keys(makers)) {
        if (!Array.isArray(a[k])) return false;
        for (const id of a[k]) {
            if (
                typeof id !== 'string' ||
                (!/^e[1-9][0-9]{0,5}_$/.test(id) && !(id === 'L1' && historial && k === 'tx')) ||
                vistos.has(id)
            )
                return false;
            vistos.add(id);
        }
    }
    if (historial && (!vistos.has('L1') || a.L1drug !== 'Biológico A · demo' || a.L1start !== '2026-09-02'))
        return false;
    if (
        Object.entries(a).some(
            ([k, v]) =>
                !Object.hasOwn(makers, k) && k !== 'score' && typeof v !== 'string' && typeof v !== 'boolean',
        )
    )
        return false;
    for (const [k, v] of Object.entries(a))
        if ((k === 'EX05' || k === 'distintas' || k === 'AC08' || k.endsWith('verified')) && typeof v !== 'boolean')
            return false;
    c.patient = a.cip;
    c.visit = a.visit;
    c.view = 'visit';
    c.pathology = 'hs';
    c.patientName = h.nombre;
    c.patientSex = h.sexo;
    c.birthDate = h.nacimiento;
    document.getElementById('secondaryDx').value = h.secundario;
    $('HI03').value = h.estado;
    $('date').value = h.fecha;
    seq = Math.max(0, ...Array.from(vistos, (id) => parseInt(id.slice(1)) || 0));
    S = a;
    return true;
}
const nuevoActo = () => 'HS-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
function abrirDerivacion() {
    if (conjunta || !['primera', 'seguimiento'].includes(S.visit)) return;
    if (!['Solicitada', 'Citada'].includes(S.MD03) || !S.MD01 || !S.MD02?.trim() || !diaValido(get('date'))) {
        show(
            'Revisar derivación',
            note('Indica la fecha de visita, el motivo, la procedencia y una derivación solicitada o citada.'),
        );
        return;
    }
    const original = datosHS(ctx);
    const turno = original.turno;
    const datos = {
        ...inicial({ ...ctx, visit: 'multidisciplinar' }),
        cip: S.cip,
        visit: 'multidisciplinar',
        patologia: 'hs',
        acto: nuevoActo(),
        enlace: S.acto,
        derFecha: original.cabecera.fecha,
        derEstado: S.MD03,
        derMotivo: S.MD01,
        derServicio: S.MD02.trim(),
    };
    const cabecera = { ...original.cabecera, fecha: '', estado: '', secundario: '' };
    const payload = {
        version: VERSION_SESION_DERMA,
        turno,
        caso: null,
        borrador: null,
        hs: { version: 1, turno, cabecera, datos },
    };
    // Reemplazar solo el borrador de la pestaña nueva. Ningún dato de la visita viaja en la URL.
    const destino = window.open('about:blank', '_blank');
    try {
        if (!destino) throw Error('Pestaña bloqueada');
        destino.opener = null;
        destino.sessionStorage.setItem(CLAVE_SESION_DERMA, JSON.stringify(payload));
        destino.location.replace(location.origin + location.pathname);
    } catch {
        destino?.close();
        show(
            'No se pudo abrir la conjunta',
            note(
                'Comprueba las ventanas emergentes y el almacenamiento de la pestaña. Tu borrador de origen sigue aquí.',
            ),
        );
    }
}
function acciones(e) {
    if (!S || host.inert) return;
    const boton = e.target.closest('button[data-action]');
    if (!boton) return;
    const [action, k, i] = boton.dataset.action.split(':');
    if (action === 'derivar') {
        abrirDerivacion();
        return;
    }
    if (action === 'md') {
        conjunta?.accion(k, i);
        return;
    }
    if (conjunta && ['fh', 'd19', 'note', 'review'].includes(action)) return;
    switch (action) {
        case 'goTop':
            document.getElementById('visitView').scrollIntoView();
            break;
        case 'open':
        case 'collapse':
            root.querySelectorAll('.block').forEach((el) => (el.open = action === 'open'));
            break;
        case 'add':
            add(k);
            save();
            break;
        case 'remove':
            removeItem(k, i);
            save();
            break;
        case 'clear':
            clearSym(k);
            save();
            break;
        case 'tx':
            go('TX');
            break;
        case 'd19':
            previewFH();
            break;
        case 'fh':
            closeD();
            openFH();
            break;
        case 'dl':
            closeD();
            go('DL');
            break;
        case 'close':
            closeD();
            break;
        case 'review':
            review();
            break;
        case 'zeros':
            ceros(false);
            break;
        case 'healthy':
            ceros(true);
            break;
        case 'note':
            notaHS();
            break;
    }
}
function notaHS() {
    if (dl().answered !== 10 || !get('DL02') || get('DL02') > get('date')) {
        show(
            'DLQI pendiente',
            note('Se requieren 10/10 respuestas con fecha válida para preparar la nota.') +
                but('Completar DLQI', 'dl'),
        );
        return;
    }
    if (
        !get('date') ||
        !get('nm').trim() ||
        !get('HI03') ||
        get('birth') > get('date') ||
        (get('birth') && get('precision')) ||
        (S.prior && get('date') <= S.prior) ||
        get('EX02') > get('date') ||
        !get('PL06')
    ) {
        show(
            'Revisar la visita',
            note(
                'Comprueba identificación, cronología, situación diagnóstica y continuidad antes de preparar la nota.',
            ),
        );
        return;
    }
    if (
        S.tx.some(
            (i) =>
                !$(i + 'verified').checked ||
                (get(i + 'end') && get(i + 'start') > get(i + 'end')) ||
                !get(i + 'drug').trim() ||
                !get(i + 'state'),
        )
    ) {
        show(
            'Tratamiento pendiente',
            note('Revisa la identidad, estado, fechas y confirmación de las líneas de tratamiento.'),
        );
        return;
    }
    const a = analizarExploracion(S);
    if (
        (((a.filas.length && get('EX01') !== 'Focal') || get('EX01') === 'Completa') && a.total === null) ||
        a.errores.length
    ) {
        show('Exploración pendiente', note(a.motivo));
        return;
    }
    const lineas = [
        'DEMOSTRACIÓN · Resumen parcial de HS · Sin guardar',
        patient() + ' · ' + fmt(get('date')) + ' · ' + (fu ? 'Seguimiento' : 'Primera visita'),
        'Hidradenitis supurativa · ' + get('HI03'),
    ];
    const extra = document.getElementById('secondaryDx').value.trim();
    if (extra) lineas.push('Diagnóstico secundario · ' + extra);
    if (a.total !== null) {
        lineas.push('IHS4 · ' + a.total + ' · ' + a.grado + ' · ' + fmt(get('EX02') || get('date')));
        lineas.push('Por región · nódulos / abscesos / fístulas no drenantes / drenantes');
        for (const f of a.filas)
            lineas.push(
                zones[f.i] +
                    (f.i === zones.length - 1 ? ' · ' + get('otraZona') : '') +
                    ' · ' +
                    f.valores.join(' / '),
            );
        if (S.history && $('response').textContent.startsWith('IHS4-55 ·'))
            lineas.push($('response').innerText.replaceAll('\n', ' · '));
    } else lineas.push('IHS4 no evaluable');
    lineas.push('DLQI de prueba · ' + dl().total + '/30 · ' + fmt(get('DL02')));
    for (const i of S.tx)
        lineas.push(
            [
                get(i + 'state'),
                get(i + 'drug'),
                get(i + 'dose'),
                get(i + 'unit'),
                get(i + 'route'),
                get(i + 'freq'),
                get(i + 'dec'),
            ]
                .filter(Boolean)
                .join(' · '),
        );
    lineas.push('Continuidad · ' + get('PL06'));
    show(
        'Resumen de prueba · sin envío',
        '<textarea class="nx-campo__control" rows="14" aria-label="Resumen parcial" readonly>' +
            esc(lineas.join('\n')) +
            '</textarea>' +
            note('Solo datos sintéticos. No acredita cierre, exportación a Excel ni envío a Farmacia.'),
    );
}
export function abrirSolicitudHS() {
    if (S && !conjunta && !host.inert) openFH();
}
export function montarHS(c, guardar) {
    ctx = c;
    fu = c.visit === 'seguimiento';
    save = guardar;
    host.hidden = false;
    if (S && (S.cip !== c.patient || S.visit !== c.visit))
        throw new Error('Identidad del borrador HS incompatible');
    if (!S)
        S = {
            ...inicial(c),
            cip: c.patient,
            visit: c.visit,
            patologia: 'hs',
            acto: nuevoActo(),
        };
    document.getElementById('txStart').value = S.history ? '02/09/2026' : '';
    document.getElementById('txCurrent').value = S.history ? 'Biológico A · demo' : '';
    if (panel.children.length) {
        refresh();
        return;
    }
    ids = [];
    if (c.visit === 'multidisciplinar') {
        conjunta = consultaConjunta(S, {
            zones,
            esc,
            ic,
            grid,
            f,
            sel,
            dt,
            fold,
            box,
            note,
            but,
            chips,
            fmt,
            get,
            dl,
            show,
            root,
            $,
            set,
            save,
            fechaValida: diaValido,
        });
    }
    const contenido = conjunta
        ? conjunta.inicio(risk() + exam() + symptoms() + dlqi() + eco() + meds() + pre())
        : (fu ? evolution() : '') +
          hist() +
          risk() +
          (!fu ? evolution() : '') +
          exam() +
          symptoms() +
          dlqi() +
          eco() +
          meds() +
          pre() +
          cx() +
          pharmacy() +
          plan();
    panel.innerHTML =
        (conjunta
            ? contenido
            : '<div class="between"><span id="age" class="sub"></span><span class="sub">Borrador de esta pestaña · ' +
              esc(S.acto) +
              '</span></div>' +
              history() +
              '<div class="tools"><select class="nx-campo__control" id="jump" aria-label="Ir a un bloque"><option value="">Ir a un bloque de la visita…</option>' +
              ids.map(([i, t]) => '<option value="' + i + '">' + t + '</option>').join('') +
              '</select><div class="line">' +
              but('Desplegar todo', 'open', 'link') +
              but('Plegar todo', 'collapse', 'link') +
              '</div></div>' +
              contenido +
              '<div class="foot"><b id="progress"></b><div class="actions">' +
              but('Arriba', 'goTop') +
              but('Solicitud a Farmacia', 'fh') +
              but('Resumen TXT', 'note') +
              but('Revisar visita', 'review', 'btn primary') +
              '</div></div>') +
        '<dialog id="dialog" aria-labelledby="modalTitle"><header><h2 id="modalTitle"></h2>' +
        but('Cerrar ×', 'close') +
        '</header><div id="dialogbody" class="stack"></div></dialog>';
    Object.keys(makers).forEach(rows);
    conjunta?.repintar();
    mostrarDano();
    refresh();
}
// La cabecera fija puede solaparse con el campo al navegar por teclado o pulsar junto al borde.
panel.addEventListener('focusin', ({ target }) => {
    if (!target.classList.contains('count')) return;
    const cab = target.closest('table').tHead.getBoundingClientRect();
    const campo = target.getBoundingClientRect();
    if (campo.top < cab.bottom + 4) window.scrollBy({ top: campo.top - cab.bottom - 8, behavior: 'instant' });
});
panel.addEventListener('click', acciones);
panel.addEventListener('input', update);
panel.addEventListener('change', (e) => {
    if (e.target.id === 'jump' && e.target.value) go(e.target.value);
    else update(e);
});
