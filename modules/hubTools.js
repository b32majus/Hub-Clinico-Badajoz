/**
 * Hub Clínico Reumatológico - Namespace Global
 *
 * Este archivo define el namespace principal que contiene todos los módulos
 * de la aplicación en formato clásico (sin import/export) para compatibilidad
 * con file:// protocol.
 *
 * IMPORTANTE: Este archivo debe cargarse PRIMERO antes que cualquier otro módulo.
 */

// N23–N24. Estados de actividad del índice, independientes de los criterios
// de respuesta y remisión clínica ACR/EULAR. ACR 2019 (PMC6884664),
// ASAS ASDAS calculator y nomenclatura 2018 (10.1136/annrheumdis-2018-213184).
// Los cuatro niveles conservan el orden visual en todas las pantallas.
function defineActivityCutoffs(label, first, second, third, labels, notes) {
    const ranges = ['<' + first, first + ' a <' + second, second + ' a ' + third, '>' + third]
        .map(range => range.replaceAll('.', ','));
    const bands = {
        labels, notes, ranges,
        legend: ranges.map((range, i) => range + ' ' + notes[i]).join(' · '),
        level(value) {
            if (!Number.isFinite(value) || value < 0) return null;
            if (value < first) return 0;
            if (value < second) return 1;
            return value <= third ? 2 : 3;
        },
        boundaries: [first, second, third]
    };
    return { label, remission: first, lowActivity: second, moderate: third, bands };
}

// Definir namespace global
window.HubTools = {
    // Utilidades generales
    utils: {},

    // Calculadoras de scores clínicos
    scores: {},

    // Homúnculo interactivo
    homunculus: {},

    // Gestión de datos y base de datos
    data: {},

    // Normalización canónica de campos
    normalizer: {},

    // Gestión de exportaciones
    export: {},

    // Control de formularios
    form: {},

    // Catálogo farmacológico publicado (búsqueda de solo lectura, sin inferencia)
    catalog: {},

    // Módulo prebiológico (v2)
    prebiologic: {},

    // Interfaz de usuario compartida (custom selects, autocompletado)
    ui: {},

    // Solicitudes a Farmacia Hospitalaria (v2)
    pharmacy: {},

    // Eventos terapéuticos y clínicos (v2)
    events: {},

    // Dashboard y visualización de pacientes
    dashboard: {
        // Umbrales de interpretación clínica para índices de actividad
        activityCutoffs: {
            // EspA - Espondilitis Anquilosante
            asdas: defineActivityCutoffs('ASDAS-CRP', 1.3, 2.1, 3.5,
                ['Enfermedad Inactiva', 'Baja Actividad', 'Actividad Alta', 'Actividad Muy Alta'],
                ['inactiva', 'baja', 'alta', 'muy alta']),
            basfi: {
                good: 4,             // < 4 = buena funcionalidad
                moderate: 6,         // 4-6 = funcionalidad moderada
                poor: 10,            // > 6 = funcionalidad limitada
                label: 'BASFI'
            },

            // APs - Artritis Psoriásica
            dapsa: {
                remission: 4,
                lowActivity: 14,
                moderate: 28,
                high: 28,
                label: 'DAPSA'
            },
            lei: {
                remission: 1,        // <= 1 = sin/mínima entesitis
                mild: 3,             // <= 3 = entesitis leve
                moderate: 5,         // <= 5 = entesitis moderada
                high: 6,             // > 5 = entesitis alta
                label: 'LEI'
            },
            pasi: {
                remission: 1,
                lowActivity: 3,
                moderate: 10,
                high: 10,
                label: 'PASI'
            },
            bsa: {
                remission: 3,
                moderate: 10,
                high: 10,
                label: 'BSA'
            },
            rapid3: {
                remission: 3,        // < 3 = remisión
                lowActivity: 6,      // 3-6 = baja actividad
                moderate: 12,        // 6-12 = actividad moderada
                high: 12,            // > 12 = actividad alta
                label: 'RAPID3'
            },

            // AR - Artritis Reumatoide
            das28: defineActivityCutoffs('DAS28', 2.6, 3.2, 5.1,
                ['Remisión', 'Baja Actividad', 'Actividad Moderada', 'Alta Actividad'],
                ['remisión', 'baja', 'moderada', 'alta']),
            cdai: {
                remission: 2.8,      // ≤ 2.8 = remisión
                lowActivity: 10,     // 2.8-10 = baja actividad
                moderate: 22,        // 10-22 = actividad moderada
                high: 22,            // > 22 = actividad alta
                label: 'CDAI'
            },
            sdai: {
                remission: 3.3,      // ≤ 3.3 = remisión
                lowActivity: 11,     // 3.3-11 = baja actividad
                moderate: 26,        // 11-26 = actividad moderada
                high: 26,            // > 26 = actividad alta
                label: 'SDAI'
            },

            // LES - Lupus Eritematoso Sistémico
            sledai2k: {
                remission: 2,
                lowActivity: 6,
                moderate: 12,
                high: 12,
                label: 'SLEDAI-2K'
            },

            // Síndrome de Sjögren
            essdai: {
                remission: 5,
                moderate: 14,
                high: 14,
                label: 'ESSDAI'
            },
            esspri: {
                remission: 3,
                lowActivity: 5,
                moderate: 7,
                high: 7,
                label: 'ESSPRI'
            },

            // Escala Visual Analógica (todas las patologías)
            evaGlobal: {
                remission: 2,        // < 2 = sin síntomas
                mild: 4,             // 2-4 = leve
                moderate: 6,         // 4-6 = moderado
                severe: 10,          // > 6 = severo
                label: 'EVA Global'
            },
            evaDolor: {
                remission: 1,        // < 1 = sin dolor
                mild: 3,             // 1-3 = leve
                moderate: 6,         // 3-6 = moderado
                severe: 10,          // > 6 = severo
                label: 'EVA Dolor'
            }
        }
    }
};

console.log('✅ HubTools namespace inicializado');
