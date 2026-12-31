// /modules/dataManager.js
// ACTUALIZACION: Patron clasico (sin import/export) + funciones adicionales para Fase 2
// Los colores de los gráficos salen de los tokens (--nx-*): el canvas de Chart.js
// no lee var(), así que se resuelven al usarlos (H-15).
function nxColor(nombre) {
    if (typeof getComputedStyle !== 'function' || typeof document === 'undefined' || !document.documentElement) return '';
    return getComputedStyle(document.documentElement).getPropertyValue('--nx-color-' + nombre).trim();
}

let appState = { isLoaded: false, db: null, lastLoadedTime: null };
const sesionR17 = (() => {
    try { return window.parent !== window ? window.parent.sesionReuma : null; }
    catch { return null; }
})();
const DB_CACHE_STORAGE = window.sessionStorage;
const LEGACY_DB_KEYS = ['hubClinicoDB', 'hubClinicoDB_loadTime', 'hubClinicoDB_limited'];

function restaurarR17(db, contrato) {
    const fallo = () => { throw new Error('Sesión R17 incompatible. Vuelve a abrir el Excel.'); };
    if (db.formatoSesion !== 'r17-1' || db.__reumaLibro?.version !== contrato.version) fallo();
    for (const hoja of contrato.hojas) {
        const { nombres, patrones, valores, filas } = db[hoja];
        const campos = new Set(contrato.cabeceras[hoja]);
        const vacia = Object.fromEntries([...campos].map(k => [k, '']));
        const plantillas = patrones.map(indices => {
            const claves = indices.map(i => nombres[i]);
            if (new Set(claves).size !== claves.length || claves.some(k => !campos.has(k))) fallo();
            return claves;
        });
        db[hoja] = filas.map(datos => {
            const claves = plantillas[datos[0]];
            if (!claves || datos.length !== claves.length + 1) fallo();
            const fila = { ...vacia };
            for (let i = 0; i < claves.length; i++) {
                const v = valores[datos[i + 1]];
                if (!['string', 'number', 'boolean'].includes(typeof v)) fallo();
                fila[claves[i]] = v;
            }
            if (typeof fila.ID_Paciente !== 'string' || !fila.ID_Paciente.trim()) fallo();
            return fila;
        });
    }
    delete db.formatoSesion;
    return db;
}

function guardarR17(db, contrato, hora) {
    const s = DB_CACHE_STORAGE;
    const fecha = 'hubClinicoDB_loadTime', parcial = 'hubClinicoDB_limited';
    const json = serializarR17(db, contrato);
    if (new Blob([json]).size > 4096 * 1024) return false;
    const anterior = s.getItem(fecha), marca = s.getItem(parcial);
    try {
        s.setItem(fecha, String(hora));
        s.removeItem(parcial);
        // Última operación atómica. Si falla por cuota, el libro anterior sigue intacto.
        s.setItem('hubClinicoDB', json);
        return true;
    } catch {
        if (anterior === null) s.removeItem(fecha);
        else s.setItem(fecha, anterior);
        if (marca !== null) s.setItem(parcial, marca);
        return false;
    }
}

// Cada carga crea arrays nuevos. El índice no retiene libros sustituidos.
const cohortesR17 = new WeakMap();
const agregadosR17 = new WeakMap();
function cohorteEstadistica(hojas) {
    const db = appState.db;
    if (db?.__reumaLibro?.version !== 'reuma-r17')
        return selectLatestVisitPerPatient(buildNormalizedAllVisits(hojas));
    if (!agregadosR17.has(db)) agregadosR17.set(db, new Map());
    const cache = agregadosR17.get(db);
    const clave = hojas.join(',');
    if (!cache.has(clave)) {
        const ultimas = buildNormalizedAllVisits(hojas);
        // Ya se ha aplicado el desempate por CIP y hoja. Solo falta el orden global.
        if (hojas.length > 1) ultimas.sort((a,b) => compareVisitDates(
            parseVisitDate(a.Fecha_Visita), parseVisitDate(b.Fecha_Visita), 'desc'));
        cache.set(clave, ultimas);
    }
    return cache.get(clave);
}
const porPacienteR17 = new WeakMap();
function visitasDelPaciente(hoja, cip) {
    if (sesionR17?.actual && sesionR17.actual.db === appState.db) {
        const vacia = Object.fromEntries(HubTools.reumaR17.cabeceras[hoja].map(k => [k, '']));
        return sesionR17.actual.visitas(hoja, cip).map(f => ({ ...vacia, ...f }));
    }
    const filas = appState.db?.[hoja] || [];
    if (appState.db?.__reumaLibro?.version !== 'reuma-r17')
        return filas.filter(f => f.ID_Paciente === cip);
    if (!porPacienteR17.has(filas)) {
        const indice = new Map();
        for (const fila of filas) {
            if (!indice.has(fila.ID_Paciente)) indice.set(fila.ID_Paciente, []);
            indice.get(fila.ID_Paciente).push(fila);
        }
        porPacienteR17.set(filas, indice);
    }
    return porPacienteR17.get(filas).get(cip) || [];
}

function normalizeSheetKey(value) {
    return (value || '')
        .toString()
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Guarda la base de datos en sessionStorage con manejo inteligente de tamaño
 * Si la BD es demasiado grande, guarda solo una versión limitada
 */
function saveToSessionStorage() {
    /**
     * Intenta guardar con un límite de visitas dado.
     * Retorna true si tuvo éxito, false si QuotaExceededError.
     */
    function tryStore(visitLimit) {
        const dbToStore = visitLimit
            ? {
                ...appState.db,
                ESPA: (appState.db?.ESPA || []).slice(-visitLimit),
                APS: (appState.db?.APS || []).slice(-visitLimit),
                AR: (appState.db?.AR || []).slice(-visitLimit),
                LES: (appState.db?.LES || []).slice(-visitLimit),
                SJOGREN: (appState.db?.SJOGREN || []).slice(-visitLimit)
            }
            : appState.db;

        const json = JSON.stringify(dbToStore);
        DB_CACHE_STORAGE.setItem('hubClinicoDB', json);
        DB_CACHE_STORAGE.setItem('hubClinicoDB_limited', visitLimit ? 'true' : 'false');
        return json;
    }

    try {
        const data = JSON.stringify(appState.db);
        const sizeKB = new Blob([data]).size / 1024;
        const sizeMB = sizeKB / 1024;

        if (sizeKB <= 4096) {
            // Cabe completa
            tryStore(null);
            DB_CACHE_STORAGE.removeItem('hubClinicoDB_limited');
            console.log(`Base de datos completa guardada en sessionStorage (${sizeKB.toFixed(0)}KB).`);
            return;
        }

        // Fallback en cascada: 100 -> 30 visitas
        console.warn(`Base de datos grande (${sizeMB.toFixed(2)}MB). Intentando versión limitada.`);

        var stored = false;
        var limits = [100, 30];
        for (var i = 0; i < limits.length; i++) {
            try {
                tryStore(limits[i]);
                console.log('Base de datos limitada guardada (' + limits[i] + ' visitas/patología).');
                if (typeof HubTools?.utils?.mostrarNotificacion === 'function') {
                    HubTools.utils.mostrarNotificacion(
                        'BD grande. Caché limitada a últimas ' + limits[i] + ' visitas por patología.',
                        'warning'
                    );
                }
                stored = true;
                break;
            } catch (innerErr) {
                if (innerErr.name === 'QuotaExceededError' || innerErr.code === 22) {
                    console.warn('Fallback a ' + limits[i] + ' visitas falló. Intentando menos...');
                    continue;
                }
                throw innerErr; // Error no relacionado con cuota
            }
        }

        if (!stored) {
            throw new Error('No se pudo guardar ni con 30 visitas por patología.');
        }

    } catch (e) {
        console.error('Error al guardar en sessionStorage:', e);

        DB_CACHE_STORAGE.removeItem('hubClinicoDB');
        DB_CACHE_STORAGE.removeItem('hubClinicoDB_limited');

        if (typeof HubTools?.utils?.mostrarNotificacion === 'function') {
            HubTools.utils.mostrarNotificacion(
                'Error: No se pudo guardar la BD en caché. Funcionalidad limitada entre páginas.',
                'error'
            );
        }
    }
}

/**
 * Cabeceras críticas esperadas por hoja clínica.
 * No se validan TODAS las columnas, solo las que el código JS lee activamente.
 * La validación acepta aliases heredados cuando el Excel histórico y el contrato
 * actual usan nombres distintos para el mismo dato.
 */
function createHeaderRule(label, aliases) {
    return {
        label: label,
        aliases: Array.isArray(aliases) && aliases.length ? aliases : [label]
    };
}

var CRITICAL_HEADERS = {
    ESPA: [
        createHeaderRule('ID_Paciente'),
        createHeaderRule('Nombre_Paciente'),
        createHeaderRule('Sexo'),
        createHeaderRule('Fecha_Visita'),
        createHeaderRule('Tipo_Visita'),
        createHeaderRule('Diagnostico_Primario'),
        createHeaderRule('HLA_B27', ['HLA_B27', 'HLA-B27']),
        createHeaderRule('FR'),
        createHeaderRule('APCC', ['APCC', 'aPCC']),
        createHeaderRule('NAD_Total'),
        createHeaderRule('NAT_Total'),
        createHeaderRule('Dactilitis_Total'),
        createHeaderRule('Peso'),
        createHeaderRule('Talla'),
        createHeaderRule('IMC'),
        createHeaderRule('EVA_Global'),
        createHeaderRule('EVA_Dolor'),
        createHeaderRule('PCR'),
        createHeaderRule('VSG'),
        createHeaderRule('BASDAI_Result'),
        createHeaderRule('ASDAS_CRP_Result'),
        createHeaderRule('ASDAS_ESR_Result'),
        createHeaderRule('Tratamiento_Actual'),
        createHeaderRule('Decision_Terapeutica_PV', ['Decision_Terapeutica_PV', 'Decision_Terapeutica']),
        createHeaderRule('Decision_Terapeutica_SEG', ['Decision_Terapeutica_SEG', 'Decision_Terapeutica']),
        createHeaderRule('Fecha_Inicio_Tratamiento'),
        createHeaderRule('Fecha_Proxima_Revision')
    ],
    APS: [
        createHeaderRule('ID_Paciente'),
        createHeaderRule('Nombre_Paciente'),
        createHeaderRule('Sexo'),
        createHeaderRule('Fecha_Visita'),
        createHeaderRule('Tipo_Visita'),
        createHeaderRule('Diagnostico_Primario'),
        createHeaderRule('HLA_B27', ['HLA_B27', 'HLA-B27']),
        createHeaderRule('FR'),
        createHeaderRule('APCC', ['APCC', 'aPCC']),
        createHeaderRule('NAD_Total'),
        createHeaderRule('NAT_Total'),
        createHeaderRule('Dactilitis_Total'),
        createHeaderRule('Peso'),
        createHeaderRule('Talla'),
        createHeaderRule('IMC'),
        createHeaderRule('EVA_Global'),
        createHeaderRule('EVA_Dolor'),
        createHeaderRule('PCR'),
        createHeaderRule('VSG'),
        createHeaderRule('DAPSA_Result', ['DAPSA_Result', 'DAPSA', 'dapsaResult']),
        createHeaderRule('BASDAI_Result'),
        createHeaderRule('ASDAS_CRP_Result'),
        createHeaderRule('ASDAS_ESR_Result'),
        createHeaderRule('Tratamiento_Actual'),
        createHeaderRule('Decision_Terapeutica_PV', ['Decision_Terapeutica_PV', 'Decision_Terapeutica']),
        createHeaderRule('Decision_Terapeutica_SEG', ['Decision_Terapeutica_SEG', 'Decision_Terapeutica']),
        createHeaderRule('Fecha_Inicio_Tratamiento'),
        createHeaderRule('Fecha_Proxima_Revision')
    ],
    AR: [
        createHeaderRule('ID_Paciente'),
        createHeaderRule('Nombre_Paciente'),
        createHeaderRule('Sexo'),
        createHeaderRule('Fecha_Visita'),
        createHeaderRule('Tipo_Visita'),
        createHeaderRule('Diagnostico_Primario'),
        createHeaderRule('HLA_B27', ['HLA_B27', 'HLA-B27']),
        createHeaderRule('FR'),
        createHeaderRule('APCC', ['APCC', 'aPCC']),
        createHeaderRule('ANA'),
        createHeaderRule('NAD_Total'),
        createHeaderRule('NAT_Total'),
        createHeaderRule('NAD28'),
        createHeaderRule('NAT28'),
        createHeaderRule('Peso'),
        createHeaderRule('Talla'),
        createHeaderRule('IMC'),
        createHeaderRule('EVA_Global'),
        createHeaderRule('EVA_Dolor'),
        createHeaderRule('EVA_Medico'),
        createHeaderRule('PCR'),
        createHeaderRule('VSG'),
        createHeaderRule('DAS28_CRP_Result'),
        createHeaderRule('DAS28_ESR_Result'),
        createHeaderRule('CDAI_Result'),
        createHeaderRule('SDAI_Result'),
        createHeaderRule('BASDAI_Result'),
        createHeaderRule('HAQ_Total'),
        createHeaderRule('RAPID3_Score'),
        createHeaderRule('Tratamiento_Actual'),
        createHeaderRule('Decision_Terapeutica_PV', ['Decision_Terapeutica_PV', 'Decision_Terapeutica']),
        createHeaderRule('Decision_Terapeutica_SEG', ['Decision_Terapeutica_SEG', 'Decision_Terapeutica']),
        createHeaderRule('Fecha_Inicio_Tratamiento'),
        createHeaderRule('Fecha_Proxima_Revision')
    ],
    LES: [
        createHeaderRule('ID_Paciente', ['ID_Paciente', 'CIP', 'cip', 'idPaciente']),
        createHeaderRule('Fecha_Visita'),
        createHeaderRule('Tipo_Visita'),
        createHeaderRule('Diagnostico_Primario', ['Diagnostico_Primario', 'Diagnostico_Principal', 'pathology']),
        createHeaderRule('SLEDAI_2K', ['SLEDAI_2K', 'SLEDAI_2K_Result', 'SLEDAI', 'sledai2kResult']),
        createHeaderRule('SLICC_SDI', ['SLICC_SDI', 'SLICC_ACR_SDI', 'sliccAcrSdi', 'sliccSdi']),
        createHeaderRule('Estado_Prebiologico_Final'),
        createHeaderRule('Fecha_Validacion_Prebiologico')
    ],
    SJOGREN: [
        createHeaderRule('ID_Paciente', ['ID_Paciente', 'CIP', 'cip', 'idPaciente']),
        createHeaderRule('Fecha_Visita'),
        createHeaderRule('Tipo_Visita'),
        createHeaderRule('Diagnostico_Primario', ['Diagnostico_Primario', 'Diagnostico_Principal', 'pathology']),
        createHeaderRule('ESSPRI_Result', ['ESSPRI_Result', 'ESSPRI', 'esspriResult']),
        createHeaderRule('ESSDAI_Result', ['ESSDAI_Result', 'ESSDAI', 'essdaiResult']),
        createHeaderRule('Estado_Prebiologico_Final'),
        createHeaderRule('Fecha_Validacion_Prebiologico')
    ]
};

/**
 * Valida las cabeceras de una hoja clínica contra las cabeceras críticas esperadas.
 * @param {string} sheetName - Nombre de la hoja (ESPA, APS, AR).
 * @param {Array} actualHeaders - Cabeceras reales leídas de la fila 1 del worksheet.
 * @returns {Array} - Lista de cabeceras críticas faltantes (vacía si todo OK).
 */
function validateSheetHeaders(sheetName, actualHeaders) {
    var expected = CRITICAL_HEADERS[sheetName];
    if (!expected || !actualHeaders || actualHeaders.length === 0) return [];

    var missing = expected
        .filter(function(rule) {
            return !rule.aliases.some(function(alias) {
                return actualHeaders.indexOf(alias) !== -1;
            });
        })
        .map(function(rule) {
            return rule.label;
        });

    if (missing.length > 0) {
        console.warn(
            'Hoja ' + sheetName + ': faltan ' + missing.length +
            ' columnas críticas: ' + missing.join(', ')
        );
    } else {
        console.log('Hoja ' + sheetName + ': todas las cabeceras críticas presentes.');
    }

    return missing;
}

/**
 * Carga un archivo .xlsx, lo procesa con SheetJS y lo guarda en el estado de la aplicación.
 * Es el corazón del dataManager y la única función que interactúa directamente con el archivo.
 * @param {File} file - El objeto File seleccionado por el usuario desde un <input type="file">.
 * @returns {Promise<boolean>} - Devuelve 'true' si la carga fue exitosa, 'false' si falló.
 */
async function loadDatabase(file) {
    HubTools.data.errorLibro = '';
    // Evitar arrancar workers para plantillas y libros pequeños. Si el libro
    // expandido no cabe, se ofrece la misma ruta comprimida desde la portada.
    const volumen = window.abrirVolumenR17;
    if (sesionR17 || (volumen && file.size >= 1024 * 1024)) {
        try {
            const db = await (sesionR17 ? sesionR17.cargar(file) : volumen(file));
            appState.db = db;
            appState.isLoaded = true;
            appState.lastLoadedTime = Number(DB_CACHE_STORAGE.getItem('hubClinicoDB_loadTime'));
            window.dispatchEvent(new CustomEvent('databaseLoaded', { detail: db }));
            return true;
        } catch (e) {
            HubTools.data.errorLibro = e.message;
            return false;
        }
    }
    try {
        const data = await file.arrayBuffer();
        if (typeof XLSX === 'undefined' && typeof window !== 'undefined' && window.NexusExcel) {
            await window.NexusExcel.cargar();
        }
        const workbook = XLSX.read(data);
        const contrato = HubTools.reumaR17;
        const esR17 = contrato && contrato.hojas.some(h => Object.values(workbook.Sheets[h] || {})
            .some(c => c?.v === 'Acto_Anterior_ID' || c?.v === 'Med_1_Fecha_Efectiva'));
        let filasR17;

        const dbData = {};
        if (HubTools.reumaProfile) {
            const perfil = esR17 ? HubTools.reumaR17.inspeccionar(XLSX,workbook) : HubTools.reumaProfile.inspeccionar(XLSX, workbook);
            if (perfil.error) {
                HubTools.data.errorLibro = perfil.error;
                return false;
            }
            if(esR17) filasR17 = perfil.filas;
            const meta = esR17 ? {version: contrato.version, canonico:perfil.canonico} : perfil;
            dbData.__reumaLibro = { ...meta, carga: crypto.getRandomValues(new Uint32Array(4)).join('-') };
        }

        // Verificar que las hojas clínicas esperadas existen
        var requiredSheets = ['ESPA', 'APS', 'AR', 'LES', 'SJOGREN'];
        var missingSheets = requiredSheets.filter(function(s) { return !workbook.Sheets[s]; });
        if (missingSheets.length > 0) {
            console.warn('Hojas faltantes en el Excel: ' + missingSheets.join(', '));
            if (typeof HubTools?.utils?.mostrarNotificacion === 'function') {
                HubTools.utils.mostrarNotificacion(
                    'Aviso: El Excel no contiene las hojas: ' + missingSheets.join(', ') + '. Algunos datos no estarán disponibles.',
                    'warning'
                );
            }
        }

        // Itera sobre las hojas de datos de pacientes y profesionales
        ['ESPA', 'APS', 'AR', 'LES', 'SJOGREN', 'Profesionales'].forEach(sheetName => {
            if (workbook.Sheets[sheetName]) {
                let sheetData = filasR17?.[sheetName] ?? XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
                if (sheetName === 'Profesionales') {
                    sheetData = profesionalesR17(sheetData);
                }
                dbData[sheetName] = sheetData;
            }
        });

        // 3b. Validar cabeceras críticas de las hojas clínicas
        var allMissing = {};
        if(!esR17)
        ['ESPA', 'APS', 'AR', 'LES', 'SJOGREN'].forEach(function(sheet) {
            if (workbook.Sheets[sheet]) {
                var headerMatrix = XLSX.utils.sheet_to_json(workbook.Sheets[sheet], { header: 1, range: 0, blankrows: false });
                var actualHeaders = Array.isArray(headerMatrix[0]) ? headerMatrix[0].filter(function(value) {
                    return value !== undefined && value !== null && value !== '';
                }) : [];
                var missing = validateSheetHeaders(sheet, actualHeaders);
                if (missing.length > 0) {
                    allMissing[sheet] = missing;
                }
            }
        });

        if (Object.keys(allMissing).length > 0) {
            var warningLines = Object.keys(allMissing).map(function(sheet) {
                return sheet + ': ' + allMissing[sheet].join(', ');
            });
            console.warn('Cabeceras críticas faltantes:\n' + warningLines.join('\n'));

            if (typeof HubTools?.utils?.mostrarNotificacion === 'function') {
                HubTools.utils.mostrarNotificacion(
                    'Aviso: Algunas columnas esperadas no se encontraron en el Excel. ' +
                    'Puede haber funcionalidad limitada. Revise la consola para detalles.',
                    'warning'
                );
            }
        }

        var unreadableDates = countUnreadableVisitDates(dbData);
        if (unreadableDates > 0) {
            console.warn('Visitas con fecha ilegible: ' + unreadableDates);
            if (typeof HubTools?.utils?.mostrarNotificacion === 'function') {
                HubTools.utils.mostrarNotificacion('Aviso: ' + unreadableDates + ' visitas con fecha ilegible en el Excel. Revise la columna Fecha_Visita.', 'warning');
            }
        }

        // 5. Actualiza el estado global de la aplicación.
        const hora = Date.now();
        if (esR17 && !guardarR17(dbData, contrato, hora)) {
            if (!volumen) {
                HubTools.data.errorLibro = 'No hay espacio en esta pestaña para el libro completo. No se ha cargado ninguna parte del nuevo Excel.';
                return false;
            }
            try {
                Object.assign(dbData, await volumen(file));
            } catch (e) {
                HubTools.data.errorLibro = e.message;
                return false;
            }
        }
        appState.db = dbData;
        appState.isLoaded = true;
        appState.lastLoadedTime = hora;
        if (!esR17) {
            DB_CACHE_STORAGE.setItem('hubClinicoDB_loadTime', String(hora));
            saveToSessionStorage();
        }

        // Disparar evento personalizado para notificar que la BD está cargada
        window.dispatchEvent(new CustomEvent('databaseLoaded', { detail: appState.db }));
        console.log('Evento databaseLoaded disparado.');

        // 6. Devuelve 'true' para indicar que la operación fue exitosa.
        return true;

    } catch (error) {
        // Si algo falla en cualquier punto, lo capturamos aqu.
        console.error('Error crítico al cargar o procesar la base de datos:', error);

        // Reseteamos el estado para evitar que la aplicación trabaje con datos corruptos.
        appState.isLoaded = false;
        appState.db = null;

        // 7. Devuelve 'false' para indicar que la operación falló.
        return false;
    }
}

/**
 * Normaliza un nombre de profesional para comparar sin mayúsculas, tildes
 * ni espacios sobrantes.
 * @param {*} nombre - Nombre a normalizar.
 * @returns {string} Clave de comparación.
 */
function claveNombreProfesional(nombre) {
    return String(nombre || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
}

/**
 * Suma los profesionales de prueba (#1054/#1063) a la lista del Excel.
 * Los del Excel van primero y conservan sus campos; después, los de
 * window.NexusProfesionales que aún no estén, como { Nombre_Completo }.
 * Sin repetidos, comparando sin mayúsculas, tildes ni espacios sobrantes.
 * @param {Array} delExcel - Profesionales de la hoja Profesionales.
 * @returns {Array} Lista unida de profesionales.
 */
function unirProfesionales(delExcel) {
    const lista = Array.isArray(delExcel) ? delExcel.slice() : [];
    const prueba = typeof window !== 'undefined' && Array.isArray(window.NexusProfesionales)
        ? window.NexusProfesionales
        : [];
    if (!prueba.length) return lista;
    const vistos = new Set(lista.map((p) => claveNombreProfesional(p && p.Nombre_Completo)));
    prueba.forEach((nombre) => {
        const clave = claveNombreProfesional(nombre);
        if (vistos.has(clave)) return;
        vistos.add(clave);
        lista.push({ Nombre_Completo: nombre });
    });
    return lista;
}

/**
 * Devuelve la lista de profesionales: la del Excel más la lista central de
 * profesionales de prueba.
 * @returns {Array} Array de objetos de profesionales.
 */
function getProfesionales() {
    return unirProfesionales(appState.isLoaded ? appState.db?.Profesionales || [] : []);
}

/**
 * Devuelve todos los pacientes de todas las hojas
 * @returns {Array} Array de todos los pacientes
 */
function getAllPatients() {
    if (!appState.isLoaded) return [];
    const allPatients = [];
    ['ESPA', 'APS', 'AR', 'LES', 'SJOGREN'].forEach(sheetName => {
        if (appState.db?.[sheetName]) {
            allPatients.push(...appState.db[sheetName]);
        }
    });
    return allPatients;
}

/**
 * Busca un paciente por ID en todas las hojas
 * @param {string} patientId - ID del paciente (ej: "ESP-2023-001")
 * @returns {Object|null} - Datos del paciente o null si no existe
 */
function findPatientById(patientId) {
    if (!patientId) {
        return null;
    }

    if (appState.isLoaded) {
        const sheets = ['ESPA', 'APS', 'AR', 'LES', 'SJOGREN'];
        for (const sheetName of sheets) {
            const patient = visitasDelPaciente(sheetName, patientId)[0];
            if (patient) {
                const normalizeRecord = HubTools?.normalizer?.normalizeRecord;
                return typeof normalizeRecord === 'function'
                    ? normalizeRecord(patient, { pathology: sheetName.toLowerCase() })
                    : { ...patient, pathology: sheetName.toLowerCase() };
            }
        }
    }

    if (typeof window.MockPatients?.getById === 'function') {
        const mockPatient = window.MockPatients.getById(patientId);
        if (mockPatient) {
            const summary = { ...mockPatient.summary };
            if (!summary.pathology) {
                summary.pathology = mockPatient.pathology || null;
            }
            return summary;
        }
    }

    console.warn(`findPatientById: Paciente no encontrado en base de datos ni en MockPatients.`);
    return null;
}

/**
 * Obtiene todas las visitas de un paciente con estructura mejorada para el dashboard
 * @param {string} patientId - ID del paciente
 * @returns {Object} - Objeto con estructura: { allVisits, latestVisit, firstVisit, pathology, treatmentHistory, keyEvents }
 */
function getPatientHistory(patientId) {
    const emptyHistory = { allVisits: [], latestVisit: null, firstVisit: null, pathology: null, treatmentHistory: [], keyEvents: [] };

    if (appState.isLoaded) {
        const sheets = ['ESPA', 'APS', 'AR', 'LES', 'SJOGREN'];
        const visits = [];
        let pathology = null;

        sheets.forEach(sheetName => {
            const patientVisits = visitasDelPaciente(sheetName, patientId);
            patientVisits.forEach(visit => {
                const normalizeRecord = HubTools?.normalizer?.normalizeRecord;
                const normalizedVisit = typeof normalizeRecord === 'function'
                    ? normalizeRecord(visit, { pathology: sheetName.toLowerCase() })
                    : {
                        ...visit,
                        pathology: sheetName.toLowerCase(),
                        basdaiResult: visit.BASDAI_Result ?? visit.basdaiResult ?? visit.BASDAI,
                        asdasCrpResult: visit.ASDAS_CRP_Result ?? visit.asdasCrpResult ?? visit.ASDAS,
                        haqResult: visit.HAQ_Total ?? visit.haqResult ?? visit.HAQ,
                        basfiResult: visit.BASFI_Result ?? visit.basfiResult ?? visit.BASFI,
                        das28CrpResult: visit.DAS28_CRP_Result ?? visit.DAS28_CRP ?? visit.das28CrpResult ?? visit.das28Crp,
                        das28EsrResult: visit.DAS28_ESR_Result ?? visit.DAS28_ESR ?? visit.das28EsrResult ?? visit.das28Esr,
                        cdaiResult: visit.CDAI_Result ?? visit.CDAI ?? visit.cdaiResult ?? visit.cdai,
                        sdaiResult: visit.SDAI_Result ?? visit.SDAI ?? visit.sdaiResult ?? visit.sdai,
                        rapid3Result: visit.RAPID3_Score ?? visit.RAPID3 ?? visit.rapid3Result ?? visit.rapid3Total,
                        ana: visit.ANA ?? visit.ana,
                        fr: visit.FR ?? visit.fr,
                        apcc: visit.APCC ?? visit.aPCC ?? visit.apcc,
                        pcr: visit.PCR ?? visit.pcrResult,
                        vsg: visit.VSG ?? visit.vsgResult,
                        evaGlobal: visit.EVA_Global ?? visit.evaGlobal,
                        evaDolor: visit.EVA_Dolor ?? visit.evaDolor,
                        fechaVisita: visit.Fecha_Visita ?? visit.fechaVisita,
                        tratamientoActual: visit.Tratamiento_Actual ?? visit.tratamientoActual,
                        nombrePaciente: visit.Nombre_Paciente ?? visit.nombrePaciente ?? visit.Nombre,
                        sexoPaciente: visit.Sexo ?? visit.sexoPaciente,
                        tipoVisita: visit.Tipo_Visita ?? visit.tipoVisita
                    };
                visits.push(normalizedVisit);
                if (!pathology) pathology = sheetName.toLowerCase();
            });
        });

        if (visits.length > 0) {
            visits.sort((a, b) => {
                try {
                    const dateA = parseVisitDate(a.Fecha_Visita || a.fechaVisita);
                    const dateB = parseVisitDate(b.Fecha_Visita || b.fechaVisita);
                    return compareVisitDates(dateA, dateB, 'desc');
                } catch (e) {
                    console.warn('Error al ordenar fechas:', e);
                    return 0;
                }
            });

            const treatmentHistory = extractTreatmentHistory(visits);
            const keyEvents = extractKeyEvents(visits, pathology);

            return {
                allVisits: visits,
                latestVisit: visits[0],
                firstVisit: visits[visits.length - 1],
                pathology: pathology,
                treatmentHistory: treatmentHistory,
                keyEvents: keyEvents
            };
        }
    }

    // Fallback to MockPatients
    if (typeof window.MockPatients?.getById === 'function') {
        const mockPatient = window.MockPatients.getById(patientId);
        if (mockPatient) {
            // The mock data is already sorted chronologically
            const sortedVisits = [...mockPatient.visits].sort((a, b) => new Date(b.fechaVisita) - new Date(a.fechaVisita));
            return {
                allVisits: sortedVisits,
                latestVisit: sortedVisits[0],
                firstVisit: sortedVisits[sortedVisits.length - 1],
                pathology: mockPatient.pathology,
                treatmentHistory: mockPatient.treatmentHistory || [],
                keyEvents: mockPatient.keyEvents || []
            };
        }
    }

    console.warn('Base de datos no cargada y sin fallback de mock para el historial.');
    return emptyHistory;
}

/**
 * Parsea una fecha de múltiples formatos posibles. Formatos aceptados:
 * - Date válido (se devuelve tal cual; un Date inválido es ilegible).
 * - Número de serie de Excel (celda con formato fecha): se lee su fecha y la
 *   hora se ignora; no finito, < 61 (Excel cuenta un 29/02/1900 inexistente,
 *   antes del 01/03/1900 el serial no es fiable) o fuera de 1900-2100 → ilegible.
 * - Texto solo con cifras (también con signo o decimales) → ilegible (un número
 *   escrito como texto no es una fecha).
 * - Texto DD/MM/YYYY estricto: se acepta solo si la fecha existe; una fecha
 *   imposible es ilegible y no se corrige sola.
 * - Texto YYYY-MM-DD (mes y día de 1-2 cifras; detrás puede venir hora, Z u
 *   offset): se valida que el día exista y se devuelve el Date nativo
 *   («2024-03-15» sigue siendo medianoche UTC).
 * - Resto de textos: constructor nativo.
 * Nunca se inventa una fecha: lo ilegible devuelve una Date inválida (NaN).
 * @param {string|number|Date} dateStr - Fecha en formato DD/MM/YYYY, YYYY-MM-DD, número de serie de Excel o ya Date
 * @returns {Date} - Objeto Date (inválido si la fecha es ilegible)
 */
function parseVisitDate(dateStr) {
    if (!dateStr) return new Date(NaN); // '', null, undefined y el número 0 → ilegible
    if (dateStr instanceof Date) return isNaN(dateStr.getTime()) ? new Date(NaN) : dateStr;

    // Número de serie de Excel (época 30-12-1899, hora local). Un serial < 61
    // es ilegible: Excel cuenta un 29/02/1900 que no existió.
    if (typeof dateStr === 'number') {
        if (!isFinite(dateStr) || dateStr < 61) return new Date(NaN);
        var serieDate = new Date(1899, 11, 30 + Math.floor(dateStr));
        if (serieDate.getFullYear() < 1900 || serieDate.getFullYear() > 2100) return new Date(NaN);
        return serieDate;
    }

    var str = String(dateStr).trim();

    // Un número escrito como texto no es una fecha (ni año 45000 ni «1 de enero»);
    // tampoco con signo o decimales («-2024», «45000.0»)
    if (/^[+-]?\d+(?:\.\d+)?$/.test(str)) return new Date(NaN);

    // Intentar formato DD/MM/YYYY (exige 3 partes numéricas estrictas y que la fecha exista)
    if (str.includes('/')) {
        if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(str)) {
            var parts = str.split('/');
            var year = parseInt(parts[2], 10);
            var month = parseInt(parts[1], 10);
            var day = parseInt(parts[0], 10);
            var ddmmyyyy = new Date(year, month - 1, day);
            if (ddmmyyyy.getFullYear() === year && ddmmyyyy.getMonth() === month - 1 && ddmmyyyy.getDate() === day) return ddmmyyyy;
            return new Date(NaN); // fecha imposible: no se corrige sola ni desborda al mes siguiente
        }
    }

    // Intentar formato YYYY-MM-DD (mes y día de 1-2 cifras; detrás puede venir
    // hora, Z u offset): validar primero que el día exista
    var isoMatch = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?=$|[T Zz+\-\s])/);
    if (isoMatch) {
        var isoY = parseInt(isoMatch[1], 10);
        var isoM = parseInt(isoMatch[2], 10);
        var isoD = parseInt(isoMatch[3], 10);
        var isoCheck = new Date(isoY, isoM - 1, isoD);
        if (!(isoCheck.getFullYear() === isoY && isoCheck.getMonth() === isoM - 1 && isoCheck.getDate() === isoD)) {
            return new Date(NaN); // fecha imposible
        }
        var nativeIso = new Date(str);
        return isNaN(nativeIso.getTime()) ? new Date(NaN) : nativeIso;
    }

    // Intentar otros formatos nativos
    var fallback = new Date(str);
    if (!isNaN(fallback.getTime())) return fallback;

    // Si nada funciona, devolver fecha inválida (no inventar «hoy»)
    console.warn('parseVisitDate: fecha no válida');
    return new Date(NaN);
}

/**
 * Compara dos fechas de visita para ordenar. Las fechas ilegibles (Date inválida)
 * van siempre al final, en los dos sentidos del orden; nunca se inventa una fecha
 * para poder comparar.
 * @param {Date} dateA - Primera fecha (ya parseada con parseVisitDate).
 * @param {Date} dateB - Segunda fecha (ya parseada con parseVisitDate).
 * @param {string} order - 'asc' (más antigua primero) o 'desc' (más reciente primero).
 * @returns {number} Comparador estándar: negativo, 0 o positivo.
 */
function compareVisitDates(dateA, dateB, order) {
    // Sin instanceof Date: este comparador puede correr en otro contexto (check en vm)
    var unreadableA = !dateA || typeof dateA.getTime !== 'function' || isNaN(dateA.getTime());
    var unreadableB = !dateB || typeof dateB.getTime !== 'function' || isNaN(dateB.getTime());
    if (unreadableA && unreadableB) return 0;
    if (unreadableA) return 1;
    if (unreadableB) return -1;
    if (order === 'asc') return dateA - dateB;
    return dateB - dateA;
}

/**
 * Cuenta las visitas de las hojas clínicas cuya fecha está vacía, ausente o
 * ilegible (parseVisitDate devuelve una fecha inválida). Las fechas no se
 * inventan: la fecha de hoy nunca sustituye a un dato que no consta.
 * @param {Object} dbData - Base de datos cargada (hojas -> filas).
 * @returns {number} Número de visitas con fecha ilegible.
 */
function countUnreadableVisitDates(dbData) {
    var count = 0;
    var clinicalSheets = ['ESPA', 'APS', 'AR', 'LES', 'SJOGREN'];
    clinicalSheets.forEach(function(sheet) {
        var rows = dbData && Array.isArray(dbData[sheet]) ? dbData[sheet] : null;
        if (!rows) return;
        rows.forEach(function(row) {
            var value = row ? (row.Fecha_Visita || row.fechaVisita) : null;
            if (!value || isNaN(parseVisitDate(value).getTime())) count++;
        });
    });
    return count;
}

// REU-22. Una pasada por las personas de la cohorte filtrada, con solo las
// columnas pedidas. No retiene filas: el llamante agrega y descarta.
function recorrerVisitasCohorte(cohorte, claves, porPersona) {
    const columnas = new Set([...claves, 'Fecha_Visita', 'fechaVisita']);
    const compacta = !!sesionR17?.actual && sesionR17.actual.db === appState.db;
    const indices = new Map();
    const idDe = f => String(f.ID_Paciente || f.idPaciente || f.CIP || f.ID || f._id || '');
    const filasDe = (hoja, cip) => {
        if (compacta) return sesionR17.actual.proyectar(hoja, cip, columnas);
        if (!indices.has(hoja)) {
            const indice = new Map();
            for (const fila of appState.db?.[hoja] || []) {
                const id = idDe(fila);
                if (!indice.has(id)) indice.set(id, []);
                indice.get(id).push(fila);
            }
            indices.set(hoja, indice);
        }
        return (indices.get(hoja).get(cip) || []).map(fila => {
            const corta = {};
            for (const c of columnas) if (fila[c] !== undefined) corta[c] = fila[c];
            return corta;
        });
    };
    for (const persona of cohorte) {
        const hoja = persona.pathology, cip = idDe(persona);
        const filas = cip ? filasDe(hoja, cip) : [];
        for (const fila of filas) { fila.ID_Paciente = cip; fila.pathology = hoja; }
        porPersona(cip, filas, hoja);
    }
}

function getPatientIdentityKey(record, fallbackPathology) {
    var pathology = normalizeString(
        (record && (record.pathology || record.Diagnostico_Primario || record.diagnosticoPrimario)) ||
        fallbackPathology ||
        ''
    );
    var patientId = normalizeString((record && (record.ID_Paciente || record.idPaciente || record._id)) || '');
    if (patientId) return pathology + '::' + patientId;

    var patientName = normalizeString((record && (record.Nombre_Paciente || record.nombrePaciente || record._nombre)) || '');
    if (patientName) return pathology + '::name::' + patientName;

    return pathology + '::row';
}

function selectLatestVisitPerPatient(records) {
    if (!Array.isArray(records) || records.length === 0) return [];

    var latestByPatient = new Map();

    records.forEach(function(record, index) {
        var key = getPatientIdentityKey(record, record && record.pathology);
        var candidateDate = parseVisitDate((record && (record.Fecha_Visita || record.fechaVisita || record._fecha)) || '');
        var existing = latestByPatient.get(key);

        if (!existing) {
            latestByPatient.set(key, {
                record: record,
                visitDate: candidateDate,
                sourceIndex: index
            });
            return;
        }

        // Una fecha legible siempre gana a una ilegible. Entre legibles manda la
        // más reciente (empate → la de índice mayor), como antes; entre ilegibles
        // no se reemplaza (sin fecha legible no hay nada que ganar). El check de
        // ilegible replica compareVisitDates porque puede correr en otro contexto.
        var existingUnreadable = !existing.visitDate || typeof existing.visitDate.getTime !== 'function' || isNaN(existing.visitDate.getTime());
        var candidateUnreadable = !candidateDate || typeof candidateDate.getTime !== 'function' || isNaN(candidateDate.getTime());
        var shouldReplace = false;
        if (existingUnreadable && !candidateUnreadable) {
            shouldReplace = true;
        } else if (!existingUnreadable && !candidateUnreadable) {
            var candidateTime = candidateDate.getTime();
            var existingTime = existing.visitDate.getTime();
            shouldReplace = candidateTime > existingTime || (candidateTime === existingTime && index > existing.sourceIndex);
        }
        if (shouldReplace) {
            latestByPatient.set(key, {
                record: record,
                visitDate: candidateDate,
                sourceIndex: index
            });
        }
    });

    return Array.from(latestByPatient.values())
        .sort(function(a, b) {
            return compareVisitDates(a.visitDate, b.visitDate, 'desc');
        })
        .map(function(entry) {
            return entry.record;
        });
}

/**
 * Extrae el historial de cambios de tratamiento a partir de las visitas
 * @param {Array} visits - Array de visitas ordenadas cronolgicamente (reciente primero)
 * @returns {Array} - Array de { date, name, reason }
 */
function extractTreatmentHistory(visits) {
    if (visits.length === 0) return [];

    const treatments = [];
    const seenTreatments = new Set();

    // Recorrer visitas en orden cronolgico inverso (antiguo a reciente)
    for (let i = visits.length - 1; i >= 0; i--) {
        const visit = visits[i];

        // Extraer tratamiento actual - usar nombres normalizados y del Excel
        const physicalValue = Object.prototype.hasOwnProperty.call(visit, 'Tratamiento_Actual')
            ? visit.Tratamiento_Actual
            : undefined;
        const currentTreatment = (typeof physicalValue === 'string' ? physicalValue.trim() : physicalValue);
        if (!currentTreatment || currentTreatment === 'No') continue;

        // Si encontramos un tratamiento nuevo (diferente al anterior), registrarlo
        if (currentTreatment && !seenTreatments.has(currentTreatment)) {
            seenTreatments.add(currentTreatment);
            treatments.push({
                startDate: visit.Fecha_Inicio_Tratamiento || '',
                name: currentTreatment,
                reason: visit.Cambio_Motivo || visit.Motivo_Cambio || visit.motivoCambio || '',
                status: 'registrado'
            });
        }
    }

    return treatments;
}

/**
 * Extrae eventos clnicos clave a partir de las visitas mediante comparacin de valores
 * @param {Array} visits - Array de visitas ordenadas cronolgicamente (reciente primero)
 * @param {string} pathology - Tipo de patologa ('espa' o 'aps')
 * @returns {Array} - Array de { date, type, description }
 */
function extractKeyEvents(visits, pathology) {
    if (visits.length < 2) return []; // Se necesitan al menos 2 visitas para inferir eventos

    const events = [];

    // Procesar visitas en orden cronolgico (antiguo a reciente)
    for (let i = visits.length - 1; i >= 0; i--) {
        const currentVisit = visits[i];
        const previousVisit = i > 0 ? visits[i + 1] : null;
        const visitDate = currentVisit.Fecha_Visita || currentVisit.fechaVisita;

        // 1. Registrar cambios explcitos de tratamiento
        if (previousVisit) {
            const currentTx = currentVisit.biologicoSelect || currentVisit.fameSelect ||
                currentVisit.sistemicoSelect || currentVisit.Biologico ||
                currentVisit.FAME || currentVisit['Sistmico'];
            const previousTx = previousVisit.biologicoSelect || previousVisit.fameSelect ||
                previousVisit.sistemicoSelect || previousVisit.Biologico ||
                previousVisit.FAME || previousVisit['Sistmico'];

            if (currentTx && previousTx && currentTx !== previousTx) {
                events.push({
                    date: visitDate,
                    type: 'treatment',
                    description: `Cambio de tratamiento: ${previousTx} ? ${currentTx}`
                });
            }
        }

        // 2. Detectar eventos adversos si estn registrados
        if (currentVisit.efectosAdversos || currentVisit.adverseEvents) {
            events.push({
                date: visitDate,
                type: 'adverse',
                description: currentVisit.efectosAdversos || currentVisit.adverseEvents
            });
        }

        // N22. No inferir brote o remisión a partir de BASDAI ni HAQ.
        if (previousVisit) {
            let isFlare = false;
            let flareReason = '';

            if (pathology === 'espa' || pathology === 'ESPA') {
                // Comparar ASDAS-CRP
                const currASDAS = parseStrictNumber(currentVisit.asdasCrpResult || currentVisit.ASDAS);
                const prevASDAS = parseStrictNumber(previousVisit.asdasCrpResult || previousVisit.ASDAS);

                if (currASDAS !== null && prevASDAS !== null && currASDAS > prevASDAS + 0.8) {
                    isFlare = true;
                    flareReason = `ASDAS ? (${prevASDAS.toFixed(2)} ? ${currASDAS.toFixed(2)})`;
                }
            } else if (pathology === 'aps' || pathology === 'APS') {
                // Comparar RAPID3
                const currRAPID3 = parseStrictNumber(currentVisit.rapid3Result || currentVisit.RAPID3);
                const prevRAPID3 = parseStrictNumber(previousVisit.rapid3Result || previousVisit.RAPID3);

                if (currRAPID3 !== null && prevRAPID3 !== null && currRAPID3 > prevRAPID3 + 2) {
                    isFlare = true;
                    flareReason = `RAPID3 ? (${prevRAPID3.toFixed(1)} ? ${currRAPID3.toFixed(1)})`;
                }
            }

            if (isFlare) {
                events.push({
                    date: visitDate,
                    type: 'flare',
                    description: `Brote clnico detectado: ${flareReason}`
                });
            }
        }

    }

    // Ordenar eventos por fecha (ascendente)
    events.sort((a, b) => {
        return compareVisitDates(parseVisitDate(a.date), parseVisitDate(b.date), 'asc');
    });

    return events;
}

/**
 * Intenta inicializar la base de datos desde sessionStorage al cargar la página.
 * @returns {boolean} - Devuelve 'true' si la carga fue exitosa, 'false' si no.
 */
function initDatabaseFromStorage() {
    if (appState.isLoaded) {
        console.log('DB ya cargada, omitiendo carga desde localStorage.');
        return true;
    }

    try {
        const storedDb = DB_CACHE_STORAGE.getItem('hubClinicoDB');
        if (storedDb) {
            if (storedDb.startsWith('R17E.') && !sesionR17?.actual) {
                window.location.replace('modules/r17/sesion.html');
                return false;
            }
            const copia = sesionR17?.actual?.db || JSON.parse(storedDb);
            const dbData = copia.formatoSesion ? restaurarR17(copia, HubTools.reumaR17) : copia;
            appState.db = dbData;
            appState.isLoaded = true;
            appState.lastLoadedTime = parseInt(DB_CACHE_STORAGE.getItem('hubClinicoDB_loadTime') || '', 10) || null;
            console.log('Base de datos cargada desde sessionStorage.');

            // Disparar evento para que otros scripts sepan que los datos están listos.
            // Usamos un pequeño timeout para asegurar que los listeners de otros scripts ya están registrados.
            setTimeout(() => {
                window.dispatchEvent(new CustomEvent('databaseLoaded', { detail: appState.db }));
                console.log('Evento databaseLoaded disparado desde sessionStorage.');
            }, 100);

            return true;
        }
    } catch (e) {
        console.error('Error al cargar la base de datos desde sessionStorage:', e);
        DB_CACHE_STORAGE.removeItem('hubClinicoDB'); // Limpiar datos corruptos
        DB_CACHE_STORAGE.removeItem('hubClinicoDB_loadTime');
        DB_CACHE_STORAGE.removeItem('hubClinicoDB_limited');
    }

    LEGACY_DB_KEYS.forEach(function(key) {
        localStorage.removeItem(key);
    });

    return false;
}


// =====================================
// FUNCIONES PARA DATOS REALES DEL EXCEL
// =====================================

function normalizeString(value) {
    if (value === undefined || value === null) return '';
    return value.toString().trim().toLowerCase();
}

function parseStrictNumber(value) {
    if (value === undefined || value === null || value === '') return null;
    const raw = typeof value === 'string' ? value.trim().replace(',', '.') : value;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
}

function getFieldValue(record, keys) {
    for (const key of keys) {
        if (record[key] !== undefined && record[key] !== null && record[key] !== '') {
            return record[key];
        }
    }
    return null;
}

function getNumericFieldValue(record, keys) {
    const value = getFieldValue(record, keys);
    if (value === null || typeof value === 'boolean' || String(value).trim() === '') return null;
    return parseStrictNumber(value);
}

function parseFilterDate(value) {
    if (!value) return null;
    const parsed = parseVisitDate(value);
    if (!(parsed instanceof Date) || Number.isNaN(parsed.getTime())) return null;
    return parsed;
}

function getVisitDateValue(record) {
    const dateValue = getFieldValue(record, ['Fecha_Visita', 'fechaVisita']);
    if (!dateValue) return null;
    const parsed = parseVisitDate(dateValue);
    if (Number.isNaN(parsed.getTime())) return null;
    return parsed;
}

function normalizeYesNo(value) {
    const normalized = normalizeString(value);
    if (!normalized) return null;

    if (['si', 's', 'true', '1', 'positivo', 'positive', 'pos'].includes(normalized)) {
        return true;
    }
    if (['no', 'false', '0', 'negativo', 'negative', 'neg'].includes(normalized)) {
        return false;
    }

    return null;
}

function getAgeValue(record) {
    const directAge = getNumericFieldValue(record, ['Edad', 'edad']);
    if (directAge !== null) return directAge;

    const birthDate = getFieldValue(record, [
        'Fecha_Nacimiento', 'fechaNacimiento', 'fecha_nacimiento', 'Nacimiento'
    ]);
    if (!birthDate) return null;

    if (typeof HubTools?.utils?.calcularEdad === 'function') {
        const age = HubTools.utils.calcularEdad(birthDate.toString());
        return typeof age === 'number' && !Number.isNaN(age) ? age : null;
    }

    const parsedBirth = parseVisitDate(birthDate);
    if (Number.isNaN(parsedBirth.getTime())) return null;

    const today = new Date();
    let age = today.getFullYear() - parsedBirth.getFullYear();
    const monthDiff = today.getMonth() - parsedBirth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < parsedBirth.getDate())) {
        age -= 1;
    }
    return age;
}

const METRIC_FIELDS = {
    BASDAI: 'basdaiResult',
    BASFI: 'basfiResult',
    ASDAS: 'asdasCrpResult',
    DAS28_CRP: 'das28CrpResult',
    DAS28_ESR: 'das28EsrResult',
    CDAI: 'cdaiResult',
    SDAI: 'sdaiResult',
    RAPID3: 'rapid3Result',
    HAQ: 'haqResult',
    PCR: ['PCR', 'pcrResult', 'pcr'],
    VSG: ['VSG', 'vsgResult', 'vsg'],
    EVA_DOLOR: ['EVA_Dolor', 'evaDolor', 'eva_dolor'],
    EVA_GLOBAL: ['EVA_Global', 'evaGlobal', 'eva_global'],
    SLEDAI_2K: 'sledai2kResult',
    SLICC_SDI: 'sliccSdi',
    ESSPRI: 'esspriResult',
    ESSDAI: 'essdaiResult',
    DAPSA: 'dapsaResult',
    PASI: ['PASI_Score', 'PASI', 'pasiResult'],
    LEI: ['LEI_Score', 'LEI', 'leiResult'],
    BSA: ['BSA_Percentage', 'BSA', 'bsaResult'],
    PREDNISONA: ['Dosis_Prednisona', 'Dosis_Prednisona_Mg_Dia', 'dosisPrednisona'],
    EVA_SEQUEDAD_ORAL: ['EVA_Sequedad_Oral', 'evaSequedadOral'],
    EVA_SEQUEDAD_OCULAR: ['EVA_Sequedad_Ocular', 'evaSequedadOcular'],
    EVA_FATIGA_SJOGREN: ['EVA_Fatiga_Sjogren', 'evaFatigaSjogren'],
    EVA_GLOBAL_SJOGREN: ['EVA_Global_Sjogren', 'evaGlobalSjogren'],
    EVA_DOLOR_SJOGREN: ['EVA_Dolor_Sjogren', 'evaDolorSjogren'],
    EVA_FATIGA_LES: ['EVA_Fatiga_LES', 'evaFatigaLes']
};

const nombresMetricas = new Map();
function resolveMetricKey(metricLabel) {
    if (!nombresMetricas.has(metricLabel)) nombresMetricas.set(metricLabel, identificarMetrica(metricLabel));
    return nombresMetricas.get(metricLabel);
}
function identificarMetrica(metricLabel) {
    const normalized = normalizeString(metricLabel).replace(/\s+/g, '');
    if (normalized === 'basdai') return 'BASDAI';
    if (normalized === 'basfi') return 'BASFI';
    if (normalized === 'asdas') return 'ASDAS';
    if (normalized.includes('das28') && normalized.includes('crp')) return 'DAS28_CRP';
    if (normalized.includes('das28') && (normalized.includes('esr') || normalized.includes('vsg'))) return 'DAS28_ESR';
    if (normalized.startsWith('das28')) return 'DAS28_CRP';
    if (normalized === 'cdai') return 'CDAI';
    if (normalized === 'sdai') return 'SDAI';
    if (normalized === 'rapid3') return 'RAPID3';
    if (normalized === 'haq') return 'HAQ';
    if (normalized === 'pcr') return 'PCR';
    if (normalized === 'vsg') return 'VSG';
    if (normalized === 'evadolor') return 'EVA_DOLOR';
    if (normalized === 'evaglobal') return 'EVA_GLOBAL';
    if (normalized === 'eva_fatiga_les') return 'EVA_FATIGA_LES';
    if (normalized === 'sledai2k' || normalized === 'sledai_2k' || normalized === 'sledai') return 'SLEDAI_2K';
    if (normalized.includes('slicc')) return 'SLICC_SDI';
    if (normalized === 'esspri') return 'ESSPRI';
    if (normalized === 'essdai') return 'ESSDAI';
    if (normalized === 'dapsa') return 'DAPSA';
    if (normalized === 'pasi') return 'PASI';
    if (normalized === 'lei') return 'LEI';
    if (normalized === 'bsa') return 'BSA';
    if (normalized.includes('prednisona')) return 'PREDNISONA';
    if (normalized.includes('sequedad') && normalized.includes('oral')) return 'EVA_SEQUEDAD_ORAL';
    if (normalized.includes('sequedad') && normalized.includes('ocular')) return 'EVA_SEQUEDAD_OCULAR';
    if (normalized.includes('global') && normalized.includes('sjogren')) return 'EVA_GLOBAL_SJOGREN';
    if (normalized.includes('fatiga') && normalized.includes('sjogren')) return 'EVA_FATIGA_SJOGREN';
    if (normalized.includes('dolor') && normalized.includes('sjogren')) return 'EVA_DOLOR_SJOGREN';
    return null;
}

function getMetricValue(record, metricLabel) {
    let key = resolveMetricKey(metricLabel);
    if (!key || !METRIC_FIELDS[key]) return null;
    const diagnosis = record?.pathology || record?.Diagnostico_Primario || record?.diagnosticoPrimario;
    if (['EVA_DOLOR', 'EVA_GLOBAL'].includes(key) && HubTools.normalizer.normalizePathology(diagnosis) === 'sjogren') key += '_SJOGREN';
    if (key.endsWith('_SJOGREN')) {
        return HubTools.normalizer.evaSjogren(record, { EVA_DOLOR_SJOGREN: 'evaDolor', EVA_GLOBAL_SJOGREN: 'evaGlobal', EVA_FATIGA_SJOGREN: 'evaFatiga' }[key]);
    }
    // #1160: la PCR se compara siempre en mg/L; sin unidad no cuenta.
    if (key === 'PCR') return HubTools.normalizer.pcrEnMgL(record);
    // REU-20: BASFI es solo EspA y puntúa de 0 a 10; ausente no es cero.
    if (key === 'BASFI') {
        if (HubTools.normalizer.normalizePathology(diagnosis || '') !== 'espa') return null;
        const value = HubTools.normalizer.cohortScore(record, 'basfiResult');
        return value !== null && value >= 0 && value <= 10 ? value : null;
    }
    if (typeof METRIC_FIELDS[key] === 'string') return HubTools.normalizer.cohortScore(record, METRIC_FIELDS[key]);
    return getNumericFieldValue(record, METRIC_FIELDS[key]);
}

// N18. ASAS-EULAR 2022, rec. 9 (doi:10.1136/ard-2022-223296).
// El corte alternativo de BASDAI no define las cuatro categorías del panel.
// HAQ-DI mide función (EULAR OML, CPDAI, id 251).
function cohortClassificationNotice(label) {
    const key = resolveMetricKey(label);
    if (key === 'BASDAI') return 'BASDAI se muestra como puntuación. No se asignan las cuatro categorías de actividad.';
    if (key === 'HAQ') return 'HAQ-DI mide la limitación funcional. No se usa para clasificar la actividad ni la remisión.';
    // REU-22D. PRO, analítica y dosis no son actividad inflamatoria; SLEDAI-2K
    // no define remisión (DORIS/LLDAS exigen más criterios que la puntuación).
    if (key === 'RAPID3') return 'RAPID3 es un resultado referido por el paciente. Se muestra como puntuación.';
    if (key === 'ESSPRI') return 'ESSPRI recoge síntomas referidos. Se muestra como puntuación, no como actividad.';
    if (key === 'SLEDAI_2K') return 'SLEDAI-2K mide actividad. La puntuación sola no define remisión ni DORIS/LLDAS.';
    if (key === 'SLICC_SDI') return 'SLICC/ACR SDI mide daño acumulado. No clasifica actividad.';
    if (key === 'PCR' || key === 'VSG') return key + ' es un dato analítico. No clasifica actividad clínica.';
    if (key === 'PREDNISONA') return 'La dosis de prednisona no clasifica actividad.';
    return '';
}

const ACTIVITY_THRESHOLDS = {
    CDAI: { remission: 2.8, low: 10, moderate: 22 },
    SDAI: { remission: 3.3, low: 11, moderate: 26 },
    ESSDAI: { remission: 5, low: 14, moderate: 14 },
    DAPSA: { remission: 4, low: 14, moderate: 28 },
    PASI: { remission: 3, low: 10, moderate: 20 }
};

function cohortActivityBands(key) {
    if (key === 'ASDAS') return HubTools.dashboard.activityCutoffs.asdas.bands;
    if (key === 'DAS28_CRP' || key === 'DAS28_ESR') return HubTools.dashboard.activityCutoffs.das28.bands;
    return null;
}

function getActivityBucket(metricLabel, value) {
    const metricKey = resolveMetricKey(metricLabel);
    if (!metricKey || value === null || value === undefined) return null;

    const rule = cohortActivityBands(metricKey);
    if (rule) {
        const level = rule.level(value);
        return level === null ? null : rule.labels[level];
    }
    const thresholds = ACTIVITY_THRESHOLDS[metricKey];
    if (!thresholds) return null;

    if (metricKey === 'ESSDAI') {
        if (value < 5) return 'Baja Actividad';
        if (value < 14) return 'Moderada Actividad';
        return 'Alta Actividad';
    }

    if (value <= thresholds.remission) return 'Remisi\u00f3n';
    if (value <= thresholds.low) return 'Baja Actividad';
    if (value <= thresholds.moderate) return 'Moderada Actividad';
    return 'Alta Actividad';
}

function getBiomarkerStatus(record, markerKey) {
    const markerMap = {
        hla: ['HLA_B27', 'HLA-B27', 'hlaB27', 'hla'],
        fr: ['FR', 'fr'],
        apcc: ['APCC', 'aPCC', 'apcc']
    };
    const value = getFieldValue(record, markerMap[markerKey] || []);
    return normalizeYesNo(value);
}

function getTreatmentText(record) {
    return normalizeString(record.Tratamiento_Actual || record.tratamientoActual || '');
}

function esPerfilR17() {
    return appState.db?.__reumaLibro?.version === 'reuma-r17';
}

function evaluadorMedicacionR17() {
    const evaluador = globalThis.ReumaEstadisticasMedicacion;
    if (!evaluador || typeof evaluador.evaluarFilas !== 'function') {
        throw new Error('Evaluador de medicación vigente R17 no disponible.');
    }
    return evaluador;
}

function claveFamiliaTerapeuticaR17(valor) {
    const normalizado = normalizeString(valor).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (normalizado === 'fames') return 'FAMEs';
    if (normalizado === 'biologicos') return 'Biologicos';
    if (normalizado === 'sistemicos') return 'Sistemicos';
    return null;
}

function getTreatmentCategory(record) {
    const text = getTreatmentText(record);
    if (!text) return 'other';

    const biologicKeys = [
        'biolog', 'anti-tnf', 'adalimumab', 'etanercept', 'infliximab',
        'golimumab', 'certolizumab', 'secukinumab', 'ixekizumab',
        'ustekinumab', 'guselkumab', 'risankizumab', 'tofacitinib', 'upadacitinib'
    ];
    if (biologicKeys.some(key => text.includes(key))) return 'biologic';

    const fameKeys = ['fame', 'metotrexato', 'leflunomida', 'sulfasalazina', 'ciclosporina', 'azatioprina'];
    if (fameKeys.some(key => text.includes(key))) return 'fame';

    const systemicKeys = ['sistemic', 'aine', 'ibuprofeno', 'naproxeno', 'diclofenaco', 'indometacina', 'etoricoxib'];
    if (systemicKeys.some(key => text.includes(key))) return 'systemic';

    return 'other';
}

const COMORBIDITY_FIELDS = {
    HTA: ['Comorbilidad_HTA', 'comorbilidad_hta'],
    DM: ['Comorbilidad_DM', 'comorbilidad_dm'],
    DLP: ['Comorbilidad_DLP', 'comorbilidad_dlp'],
    ECV: ['Comorbilidad_ECV', 'comorbilidad_ecv'],
    GASTRITIS: ['Comorbilidad_Gastritis', 'comorbilidad_gastritis'],
    OBESIDAD: ['Comorbilidad_Obesidad', 'comorbilidad_obesidad'],
    OSTEOPOROSIS: ['Comorbilidad_Osteoporosis', 'comorbilidad_osteoporosis'],
    GOTA: ['Comorbilidad_Gota', 'comorbilidad_gota']
};

const EXTRA_ARTICULAR_FIELDS = {
    DIGESTIVA: ['ExtraArticular_Digestiva', 'extraArticularDigestiva'],
    UVEITIS: ['ExtraArticular_Uveitis', 'extraArticularUveitis'],
    PSORIASIS: ['ExtraArticular_Psoriasis', 'extraArticularPsoriasis']
};

function isFieldPositive(record, fieldKeys) {
    return normalizeYesNo(getFieldValue(record, fieldKeys)) === true;
}

function hasAdverseEffect(record) {
    const effect = normalizeYesNo(getFieldValue(record, ['Cambio_Efectos_Adversos', 'efectosAdversos', 'adverseEvents']));
    if (effect === true) return true;

    const description = getFieldValue(record, ['Cambio_Descripcion_Efectos', 'descripcionEfectos']);
    return normalizeString(description) !== '';
}

// Solo para comparar. Conservar en el libro y el CSV el valor de origen.
function normalizeSexForFilter(value) {
    const sex = normalizeString(value);
    if (sex === 'hombre' || sex === 'masculino') return 'm';
    if (sex === 'mujer' || sex === 'femenino') return 'f';
    return sex;
}

function applyFiltersToPatients(patients, filters) {
    console.log('?? Aplicando filtros a', patients.length, 'pacientes');
    console.log('?? Filtros activos:', filters);

    const normalizedPathology = normalizeString(filters.pathology);
    const normalizedSex = normalizeSexForFilter(filters.sex);
    const dateFrom = parseFilterDate(filters.dateFrom);
    const dateTo = parseFilterDate(filters.dateTo);
    if (dateFrom) dateFrom.setHours(0, 0, 0, 0);
    if (dateTo) dateTo.setHours(23, 59, 59, 999);

    const ageFrom = parseStrictNumber(filters.ageFrom);
    const ageTo = parseStrictNumber(filters.ageTo);
    const applyAgeFrom = ageFrom !== null;
    const applyAgeTo = ageTo !== null;

    const activityIndex = filters.activityIndex || 'BASDAI';
    // N21. Mantener compatibles las selecciones anteriores sin tilde.
    const state = filters.activityState === 'Remision' ? 'Remisión' : filters.activityState;
    const activityState = state && state !== 'Todos' && !cohortClassificationNotice(activityIndex)
        ? state : null;
    const evaDolorLimit = parseStrictNumber(filters.evaDolor);
    const evaGlobalLimit = parseStrictNumber(filters.evaGlobal);
    const applyEvaDolor = evaDolorLimit !== null && evaDolorLimit < 10;
    const applyEvaGlobal = evaGlobalLimit !== null && evaGlobalLimit < 10;

    const biomarkerFilter = filters.biomarker || '';
    const ttoTypeFilter = normalizeString(filters.ttoType);
    const ttoSpecificFilter = normalizeString(filters.ttoSpecific);
    const comorbidityFilter = (filters.comorbidity || '').toString().trim().toUpperCase();
    const extraArticularFilter = (filters.extraArticular || '').toString().trim().toUpperCase();
    const adverseEffectOnly = !!filters.adverseEffect;

    const perfilR17 = esPerfilR17();
    const familiaTerapeuticaActiva = !!ttoTypeFilter && ttoTypeFilter !== 'todos';
    const identidadTerapeutica = ttoSpecificFilter && ttoSpecificFilter !== 'todos' ? ttoSpecificFilter : '';
    const filtroTerapeuticoActivo = perfilR17 && (familiaTerapeuticaActiva || !!identidadTerapeutica);
    const familiaTerapeuticaEsperada = familiaTerapeuticaActiva
        ? claveFamiliaTerapeuticaR17(ttoTypeFilter)
        : null;
    const evaluacionTerapeuticaR17 = filtroTerapeuticoActivo
        ? evaluadorMedicacionR17().evaluarFilas(patients)
        : null;

    const result = patients.filter(p => {
        if (normalizedPathology && !['all', 'todos'].includes(normalizedPathology)) {
            const pathologyValue = normalizeString(p.pathology || p.Diagnostico_Primario || p.diagnosticoPrimario);
            if (!pathologyValue || pathologyValue !== normalizedPathology) return false;
        }

        if (dateFrom || dateTo) {
            const visitDate = getVisitDateValue(p);
            if (!visitDate) return false;
            if (dateFrom && visitDate < dateFrom) return false;
            if (dateTo && visitDate > dateTo) return false;
        }

        if (normalizedSex && !['all', 'todos'].includes(normalizedSex)) {
            const sexValue = normalizeSexForFilter(p.Sexo || p.sexoPaciente || p.sexo);
            if (!sexValue || sexValue !== normalizedSex) return false;
        }

        if (applyAgeFrom || applyAgeTo) {
            const ageValue = getAgeValue(p);
            if (ageValue === null) return false;
            if (applyAgeFrom && ageValue < ageFrom) return false;
            if (applyAgeTo && ageValue > ageTo) return false;
        }

        if (biomarkerFilter && biomarkerFilter !== 'Todos') {
            const parts = biomarkerFilter.split('_');
            const markerRaw = parts[0] || '';
            const stateRaw = parts[1] || '';
            const markerKey = normalizeString(markerRaw).replace(/[^a-z0-9]/g, '');
            const expectedPositive = normalizeString(stateRaw).includes('positive');
            let status = null;

            if (markerKey.includes('hlab27') || markerKey === 'hla') {
                status = getBiomarkerStatus(p, 'hla');
            } else if (markerKey === 'fr') {
                status = getBiomarkerStatus(p, 'fr');
            } else if (markerKey === 'apcc') {
                status = getBiomarkerStatus(p, 'apcc');
            }

            if (status === null || status !== expectedPositive) return false;
        }

        if (activityState) {
            const metricValue = getMetricValue(p, activityIndex);
            const bucket = getActivityBucket(activityIndex, metricValue);
            if (!bucket || bucket !== activityState) return false;
        }

        if (applyEvaDolor) {
            const evaDolorValue = getMetricValue(p, 'EVA Dolor');
            if (evaDolorValue === null || evaDolorValue > evaDolorLimit) return false;
        }
        if (applyEvaGlobal) {
            const evaGlobalValue = getMetricValue(p, 'EVA Global');
            if (evaGlobalValue === null || evaGlobalValue > evaGlobalLimit) return false;
        }

        if (perfilR17) {
            if (filtroTerapeuticoActivo) {
                const resultado = evaluacionTerapeuticaR17.get(p);
                if (!resultado || !resultado.evaluable) return false;
                if (familiaTerapeuticaActiva) {
                    if (!familiaTerapeuticaEsperada) return false;
                    const familia = resultado.porFamilia?.[familiaTerapeuticaEsperada];
                    if (!Array.isArray(familia)) return false;
                    if (identidadTerapeutica) {
                        if (!familia.includes(identidadTerapeutica)) return false;
                    } else if (!familia.length) {
                        return false;
                    }
                } else if (identidadTerapeutica) {
                    const identidades = Array.isArray(resultado.identidades) ? resultado.identidades : [];
                    if (!identidades.some(item => item && item.clave === identidadTerapeutica)) return false;
                }
            }
        } else {
            if (ttoTypeFilter && ttoTypeFilter !== 'todos') {
                const typeMap = { fames: 'fame', biologicos: 'biologic', sistemicos: 'systemic' };
                const expectedCategory = typeMap[ttoTypeFilter];
                const category = getTreatmentCategory(p);
                if (expectedCategory && category !== expectedCategory) return false;
            }

            if (ttoSpecificFilter && ttoSpecificFilter !== 'todos') {
                const treatmentText = getTreatmentText(p);
                if (!treatmentText || !treatmentText.includes(ttoSpecificFilter)) return false;
            }
        }

        if (comorbidityFilter && comorbidityFilter !== 'TODOS') {
            const fieldKeys = COMORBIDITY_FIELDS[comorbidityFilter];
            if (!fieldKeys || !isFieldPositive(p, fieldKeys)) return false;
        }

        if (extraArticularFilter && extraArticularFilter !== 'TODOS') {
            const fieldKeys = EXTRA_ARTICULAR_FIELDS[extraArticularFilter];
            if (!fieldKeys || !isFieldPositive(p, fieldKeys)) return false;
        }

        if (adverseEffectOnly && !hasAdverseEffect(p)) return false;

        return true;
    });

    console.log('?? Despues de filtros:', result.length, 'pacientes');
    return result;
}

// Orden de presentación estable por patología. Cada escala conserva su propia población.
const COHORT_SCALES = {
    ESPA: ['BASDAI', 'ASDAS'],
    APS: ['DAPSA', 'HAQ'],
    AR: ['DAS28_CRP', 'DAS28_ESR', 'CDAI', 'SDAI', 'RAPID3'],
    LES: ['SLEDAI_2K', 'SLICC_SDI'],
    SJOGREN: ['ESSDAI', 'ESSPRI']
};

// Intervalos exclusivamente numéricos, no categorías clínicas.
const BASFI_INTERVALS = ['0–<2', '2–<4', '4–<6', '6–<8', '8–10'];
function numericScoreDistribution(key, values) {
    if (!values.length) return null;
    const max = key === 'BASDAI' ? 10 : key === 'HAQ' ? 3 : Math.max(5, Math.ceil(values.reduce((m, v) => Math.max(m, v), 0) / 5) * 5);
    const step = max / 5;
    const labels = Array.from({length: 5}, (_, i) => {
        const a = Number((i * step).toFixed(2)), b = Number(((i + 1) * step).toFixed(2));
        return a + (i === 4 ? '–' : '–<') + b;
    });
    const data = [0, 0, 0, 0, 0];
    for (const v of values) if (v >= 0 && v <= max) data[Math.min(4, Math.floor(v / step))]++;
    return { labels, data };
}

function summarizeCohortScale(key, values) {
    const n = values.length;
    const labels = cohortActivityBands(key)?.labels || ['Remisión', 'Baja Actividad', 'Moderada Actividad', 'Alta Actividad'];
    const counts = [0, 0, 0, 0];
    let sum = 0;
    for (const value of values) {
        sum += value;
        const category = labels.indexOf(getActivityBucket(key, value));
        if (category >= 0) counts[category]++;
    }
    const classified = n > 0 && counts.reduce((a, b) => a + b, 0) === n;
    const [remission, , , high] = counts;
    // ESSDAI no tiene categoría de remisión en getActivityBucket.
    const start = key === 'ESSDAI' ? 1 : 0;
    return {
        activityLabel: key,
        activityCount: n,
        avgActivity: n ? Number((sum / n).toFixed(1)) : null,
        remissionPercent: classified && !start ? Math.round(100 * remission / n) : null,
        highActivityPercent: classified ? Math.round(100 * high / n) : null,
        activity: {
            activityLabel: key,
            labels: classified ? labels.slice(start) : [],
            distribution: classified ? null : numericScoreDistribution(key, values),
            datasets: [{ data: classified ? counts.slice(start) : [] }]
        }
    };
}

// REU-22D. Indicadores fijos por patología (decisión de Sil, 30-12): no
// dependen del selector exploratorio ni sustituyen un índice por otro. El
// porcentaje se calcula sobre quienes tienen valor válido; la ausencia, aparte.
const INDICADORES_FIJOS = {
    AR: ['AR', [
        { clave: 'CDAI', titulo: 'Remisión según CDAI', criterio: 'CDAI ≤ 2,8', cumple: v => getActivityBucket('CDAI', v) === 'Remisión' },
        { clave: 'RAPID3', titulo: 'RAPID3 medio (PRO)' }
    ]],
    APS: ['APs', [
        { clave: 'DAPSA', titulo: 'Remisión articular (DAPSA)', criterio: 'DAPSA ≤ 4', cumple: v => getActivityBucket('DAPSA', v) === 'Remisión' },
        { clave: 'MDA', titulo: 'Mínima actividad (MDA)', criterio: 'Cumple MDA según el registro', cumple: v => v === true,
            leer: p => normalizeYesNo(normalizeString(getFieldValue(p, ['MDA_Cumple', 'mdaCumple'])).normalize('NFD').replace(/[\u0300-\u036f]/g, '')) },
        { clave: 'RAPID3', titulo: 'RAPID3 medio (PRO)' }
    ]],
    ESPA: ['EspA', [
        { clave: 'ASDAS', titulo: 'Enfermedad inactiva (ASDAS-PCR)', criterio: 'ASDAS-PCR < 1,3',
            cumple: v => getActivityBucket('ASDAS', v) === cohortActivityBands('ASDAS').labels[0] },
        { clave: 'BASFI', titulo: 'BASFI medio (PRO, función)' }
    ]],
    LES: ['LES', [
        { clave: 'SLEDAI_2K', titulo: 'Actividad SLEDAI-2K media' },
        { clave: 'EVA_FATIGA_LES', titulo: 'Fatiga EVA media (PRO)',
            leer: p => { const v = getNumericFieldValue(p, METRIC_FIELDS.EVA_FATIGA_LES); return v !== null && v >= 0 && v <= 10 ? v : null; } }
    ]],
    SJOGREN: ['Sjögren', [
        { clave: 'ESSDAI', titulo: 'Baja actividad sistémica (ESSDAI)', criterio: 'ESSDAI < 5', cumple: v => getActivityBucket('ESSDAI', v) === 'Baja Actividad' },
        // Estado sintomático aceptable: Seror 2016, doi:10.1136/annrheumdis-2014-206008.
        { clave: 'ESSPRI', titulo: 'ESSPRI medio (PRO)', criterio: 'Estado sintomático aceptable: ESSPRI < 5', aceptable: v => v < 5 }
    ]]
};

function indicadoresCohorte(patients, selected) {
    return Object.entries(INDICADORES_FIJOS).flatMap(([hoja, [patologia, definiciones]]) => {
        const grupo = patients.filter(p => String(p.pathology || '').toUpperCase() === hoja);
        if (!grupo.length && selected !== hoja) return [];
        const tarjetas = definiciones.map(def => {
            const valores = grupo.map(p => def.leer ? def.leer(p) : getMetricValue(p, def.clave))
                .filter(v => v === true || v === false || (Number.isFinite(v) && v >= 0));
            const n = valores.length;
            const cuenta = regla => valores.filter(regla).length;
            return {
                clave: def.clave, titulo: def.titulo, criterio: def.criterio || '',
                tipo: def.cumple ? 'proporcion' : 'media', n, total: grupo.length, sinDato: grupo.length - n,
                cumplen: def.cumple ? cuenta(def.cumple) : def.aceptable ? cuenta(def.aceptable) : null,
                media: !def.cumple && n ? valores.reduce((a, b) => a + b, 0) / n : null
            };
        });
        return [{ hoja, patologia, pacientes: grupo.length, tarjetas }];
    });
}

function calculateRealKPIs(patients, pathologyFilter = 'Todos') {
    const total = patients.length;
    const selectedPathology = pathologyFilter && pathologyFilter !== 'Todos'
        ? pathologyFilter.toString().toUpperCase()
        : '';
    let biologicCount = 0;
    const order = COHORT_SCALES[selectedPathology] || Object.values(COHORT_SCALES).flat();
    const observations = Object.fromEntries(order.map(key => [key, []]));

    const basfiCounts = [0, 0, 0, 0, 0];
    const metricsAcc = {
        BASDAI: { sum: 0, count: 0 },
        BASFI: { sum: 0, count: 0 },
        ASDAS: { sum: 0, count: 0 },
        HAQ: { sum: 0, count: 0 },
        RAPID3: { sum: 0, count: 0 },
        DAS28_CRP: { sum: 0, count: 0 },
        DAS28_ESR: { sum: 0, count: 0 },
        CDAI: { sum: 0, count: 0 },
        SDAI: { sum: 0, count: 0 },
        EVA_Dolor: { sum: 0, count: 0 },
        EVA_Global: { sum: 0, count: 0 },
        EVA_Medico: { sum: 0, count: 0 },
        PCR: { sum: 0, count: 0 },
        VSG: { sum: 0, count: 0 },
        PASI: { sum: 0, count: 0 },
        LEI: { sum: 0, count: 0 },
        SLEDAI_2K: { sum: 0, count: 0 },
        SLICC_SDI: { sum: 0, count: 0 },
        ESSPRI: { sum: 0, count: 0 },
        ESSDAI: { sum: 0, count: 0 },
        DAPSA: { sum: 0, count: 0 },
        BSA: { sum: 0, count: 0 },
        PREDNISONA: { sum: 0, count: 0 },
        EVA_SEQUEDAD_ORAL: { sum: 0, count: 0 },
        EVA_SEQUEDAD_OCULAR: { sum: 0, count: 0 },
        EVA_FATIGA_SJOGREN: { sum: 0, count: 0 },
        EVA_GLOBAL_SJOGREN: { sum: 0, count: 0 },
        EVA_DOLOR_SJOGREN: { sum: 0, count: 0 }
    };

    const pushMetric = (key, value) => {
        if (value !== null && !Number.isNaN(value)) {
            metricsAcc[key].sum += value;
            metricsAcc[key].count += 1;
        }
    };

    patients.forEach(p => {
        const patientPathology = (p.pathology || p.Diagnostico_Primario || p.diagnosticoPrimario || '').toString().toUpperCase();
        const effectivePathology = selectedPathology || patientPathology;

        const evaDolor = getMetricValue(p, 'EVA_DOLOR');
        const evaGlobal = getMetricValue(p, 'EVA_GLOBAL');
        const evaMedico = getNumericFieldValue(p, ['EVA_Medico', 'evaMedico']);
        const pcr = getMetricValue(p, 'PCR');
        const vsg = getMetricValue(p, 'VSG');
        const pasi = getNumericFieldValue(p, ['PASI_Score', 'pasiScore', 'PASI']);
        const lei = getNumericFieldValue(p, ['LEI_Score', 'leiScore', 'LEI']);

        pushMetric('EVA_Dolor', evaDolor);
        pushMetric('EVA_Global', evaGlobal);
        pushMetric('EVA_Medico', evaMedico);
        pushMetric('PCR', pcr);
        pushMetric('VSG', vsg);
        pushMetric('PASI', pasi);
        pushMetric('LEI', lei);

        const prednisona = getMetricValue(p, 'PREDNISONA');
        const evaSequedadOral = getMetricValue(p, 'EVA_SEQUEDAD_ORAL');
        const evaSequedadOcular = getMetricValue(p, 'EVA_SEQUEDAD_OCULAR');
        const evaFatigaSjogren = getMetricValue(p, 'EVA_FATIGA_SJOGREN');
        const evaDolorSjogren = getMetricValue(p, 'EVA_DOLOR_SJOGREN');
        const bsa = getMetricValue(p, 'BSA');

        pushMetric('PREDNISONA', prednisona);
        pushMetric('EVA_SEQUEDAD_ORAL', evaSequedadOral);
        pushMetric('EVA_SEQUEDAD_OCULAR', evaSequedadOcular);
        pushMetric('EVA_FATIGA_SJOGREN', evaFatigaSjogren);
        pushMetric('EVA_DOLOR_SJOGREN', evaDolorSjogren);
        pushMetric('EVA_GLOBAL_SJOGREN', getMetricValue(p, 'EVA_GLOBAL_SJOGREN'));
        pushMetric('BSA', bsa);
        const basfi = getMetricValue(p, 'BASFI');
        pushMetric('BASFI', basfi);
        if (basfi !== null) basfiCounts[Math.min(4, Math.floor(basfi / 2))]++;

        // Una visita puede contribuir a varias escalas, una sola vez a cada una.
        for (const key of COHORT_SCALES[effectivePathology] || []) {
            const value = getMetricValue(p, key);
            if (!Number.isFinite(value) || value < 0) continue;
            observations[key].push(value);
            pushMetric(key, value);
        }
        // RAPID3 también aparece como medida complementaria de APs.
        if (selectedPathology === 'APS') {
            const rapid3 = getMetricValue(p, 'RAPID3');
            if (Number.isFinite(rapid3) && rapid3 >= 0) pushMetric('RAPID3', rapid3);
        }

        if (getTreatmentCategory(p) === 'biologic') {
            biologicCount += 1;
        }
    });

    const metrics = {};
    Object.entries(metricsAcc).forEach(([key, acc]) => {
        metrics[key] = acc.count > 0 ? parseFloat((acc.sum / acc.count).toFixed(2)) : null;
    });

    const scales = order.filter(key => observations[key].length)
        .map(key => summarizeCohortScale(key, observations[key]));
    const primary = scales[0] || summarizeCohortScale(selectedPathology ? order[0] : '', []);
    return {
        totalPatients: total,
        ...primary,
        scales,
        indicadores: indicadoresCohorte(patients, selectedPathology),
        biologicPercent: total ? Math.round((biologicCount / total) * 100) : null,
        metrics,
        basfiDistribution: { labels: BASFI_INTERVALS, data: basfiCounts },
        metricCounts: Object.fromEntries(Object.entries(metricsAcc).map(([key, acc]) => [key, acc.count]))
    };
}

function generateRealChartData(patients, filters, activity) {
    // =====================
    // GRFICO DE TRATAMIENTOS (Barras)
    // =====================
    const treatmentCounts = {};
    patients.forEach(p => {
        let tto = p.Tratamiento_Actual || 'No consta';
        if (typeof tto === 'string' && tto.length > 25) tto = tto.substring(0, 22) + '...';
        treatmentCounts[tto] = (treatmentCounts[tto] || 0) + 1;
    });

    const sortedTreatments = Object.entries(treatmentCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);

    let treatmentLabels = sortedTreatments.map(t => t[0]);
    let treatmentValues = sortedTreatments.map(t => t[1]);
    // Una sola serie: un solo color (la intensidad no depende del puesto en la lista).
    let treatmentColors = sortedTreatments.map(() => nxColor('serie-1'));

    if (!treatmentLabels.length) {
        treatmentLabels = ['Sin datos'];
        treatmentValues = [0];
        treatmentColors = [nxColor('tenue')];
    }

    console.log('?? Treatment counts (barras):', treatmentLabels.length, 'tratamientos');

    // =====================
    // GRFICO DE COMORBILIDADES (Barras)
    // =====================
    const comorbidityCounts = {};
    const comorbidityLabelsMap = {
        HTA: 'Hipertensin',
        DM: 'Diabetes',
        DLP: 'Dislipidemia',
        ECV: 'Enf. Cardiovascular',
        GASTRITIS: 'Gastritis',
        OBESIDAD: 'Obesidad',
        OSTEOPOROSIS: 'Osteoporosis',
        GOTA: 'Gota'
    };

    Object.keys(COMORBIDITY_FIELDS).forEach(key => {
        comorbidityCounts[key] = 0;
    });

    patients.forEach(p => {
        Object.entries(COMORBIDITY_FIELDS).forEach(([label, fields]) => {
            if (isFieldPositive(p, fields)) {
                comorbidityCounts[label] += 1;
            }
        });
    });

    const comorbiditySorted = Object.entries(comorbidityCounts)
        .filter(([, count]) => count > 0)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8);

    const comorbidityLabels = comorbiditySorted.length
        ? comorbiditySorted.map(item => comorbidityLabelsMap[item[0]] || item[0])
        : ['Sin datos'];
    const comorbidityValues = comorbiditySorted.length
        ? comorbiditySorted.map(item => item[1])
        : [0];

    const comorbidityColors = comorbiditySorted.map(() => nxColor('serie-3'));

    console.log('?? Comorbidity counts:', comorbidityLabels.length, 'comorbilidades');

    // =====================
    // Correlación de dos mediciones de la misma visita seleccionada.
    const scatterX = filters.scatterX || 'BASDAI';
    const scatterY = filters.scatterY || 'ASDAS';
    const xMetric = scatterX === 'SLEDAI-2K' ? 'SLEDAI_2K' : scatterX;
    const yMetric = scatterY === 'SLEDAI-2K' ? 'SLEDAI_2K' : scatterY;
    const eligiblePairs = [];
    for (const patient of patients) {
        const x = getMetricValue(patient, xMetric);
        const y = getMetricValue(patient, yMetric);
        if (Number.isFinite(x) && Number.isFinite(y)) eligiblePairs.push({ x, y });
    }

    return {
        activity,
        treatment: {
            labels: treatmentLabels,
            datasets: [{
                data: treatmentValues,
                backgroundColor: treatmentColors
            }]
        },
        comorbidity: {
            labels: comorbidityLabels,
            datasets: [{
                data: comorbidityValues,
                backgroundColor: comorbidityColors
            }]
        },
        correlation: {
            datasets: [{
                data: eligiblePairs,
                label: `${scatterX} frente a ${scatterY}`
            }],
            eligiblePairCount: eligiblePairs.length,
            xLabel: scatterX,
            yLabel: scatterY
        }
    };
}

/**
 * Construye la lista de visitas normalizadas de las hojas indicadas
 * (ayudante compartido por getRealPoblationalData y getTreatmentFilterOptions).
 * @param {Array} sheetsToProcess - Nombres de hoja a recorrer.
 * @returns {Array} Array de visitas normalizadas.
 */
function buildNormalizedAllVisits(sheetsToProcess) {
    // Solo Estadísticas consume este ayudante. En R17 la identidad y la fecha
    // ya son canónicas. Aplicar el mismo desempate antes de copiar cientos de campos.
    if (appState.db?.__reumaLibro?.version === 'reuma-r17') {
        return sheetsToProcess.flatMap(hoja => {
            const filas = appState.db[hoja] || [];
            if (!cohortesR17.has(filas)) {
                const referencias = filas.map(fila => ({
                    ID_Paciente: fila.ID_Paciente, Fecha_Visita: fila.Fecha_Visita, pathology: hoja, fila
                }));
                const ultimas = selectLatestVisitPerPatient(referencias).map(({ fila }) => {
                    if (sesionR17?.actual) fila = sesionR17.actual.leer(fila);
                    const extra = { pathology: hoja, diagnosticoPrimario: hoja.toLowerCase() };
                    const v = HubTools.normalizer?.normalizeRecord?.(fila, extra) || { ...fila, ...extra };
                    v._id = v.idPaciente || fila.ID_Paciente;
                    v._nombre = v.nombrePaciente || fila.Nombre_Paciente;
                    v._sexo = v.sexoPaciente || fila.Sexo;
                    v._fecha = v.fechaVisita || fila.Fecha_Visita;
                    v._tratamiento = v.tratamientoActual || fila.Tratamiento_Actual || '';
                    return Object.freeze(v);
                });
                cohortesR17.set(filas, ultimas);
            }
            return cohortesR17.get(filas);
        });
    }
    let allVisits = [];
    sheetsToProcess.forEach(sheetName => {
        if (appState.db?.[sheetName]) {
            console.log(`Procesando hoja ${sheetName}: ${appState.db[sheetName].length} registros`);

            appState.db[sheetName].forEach(visit => {
                const normalizeRecord = HubTools?.normalizer?.normalizeRecord;
                const canonicalVisit = typeof normalizeRecord === 'function'
                    ? normalizeRecord(visit, { pathology: sheetName, diagnosticoPrimario: sheetName.toLowerCase() })
                    : visit;
                const normalizedVisit = {
                    ...visit,
                    ...canonicalVisit,
                    pathology: sheetName,
                    _id: canonicalVisit?.idPaciente || visit.ID_Paciente || '',
                    _nombre: canonicalVisit?.nombrePaciente || visit.Nombre_Paciente || '',
                    _sexo: canonicalVisit?.sexoPaciente || visit.Sexo || '',
                    _fecha: canonicalVisit?.fechaVisita || visit.Fecha_Visita || '',
                    _tratamiento: canonicalVisit?.tratamientoActual || visit.Tratamiento_Actual || ''
                };
                allVisits.push(normalizedVisit);
            });
        }
    });
    return allVisits;
}

/**
 * Obtiene datos poblacionales reales del Excel.
 * Para estadísticas poblacionales se usa una única fila por paciente:
 * siempre la última visita registrada, para reflejar el estado actual.
 */
function getRealPoblationalData(filters = {}) {
    if (!appState.isLoaded || !appState.db) {
        console.warn('Base de datos no cargada para estadísticas poblacionales.');
        return { filteredCohort: [], kpis: null, chartData: null };
    }

    const pathologyFilter = filters.pathology || 'Todos';
    console.log('getRealPoblationalData - Filtro patología:', pathologyFilter);

    const sheetsToProcess = pathologyFilter === 'Todos' || !pathologyFilter
        ? ['ESPA', 'APS', 'AR', 'LES', 'SJOGREN']
        : [pathologyFilter];

    const latestPatients = cohorteEstadistica(sheetsToProcess);

    console.log('Cohorte estadística consolidada:', {
        totalVisitas: sheetsToProcess.reduce((n,h) => n + (appState.db[h]?.length || 0), 0),
        totalPacientesUnicos: latestPatients.length,
        pathologyFilter: pathologyFilter
    });

    if (latestPatients.length > 0) {
        const firstPatient = latestPatients[0];
        console.log('Columnas disponibles:', Object.keys(firstPatient).slice(0, 15));
        console.log('Valores de métricas (primer paciente único):', {
            BASDAI_Result: firstPatient.BASDAI_Result,
            ASDAS_CRP_Result: firstPatient.ASDAS_CRP_Result,
            HAQ_Total: firstPatient.HAQ_Total,
            EVA_Dolor: firstPatient.EVA_Dolor,
            Tratamiento_Actual: firstPatient.Tratamiento_Actual,
            pathology: firstPatient.pathology
        });
    }

    let filteredCohort = applyFiltersToPatients(latestPatients, filters);
    console.log(`Después de filtros: ${filteredCohort.length} pacientes únicos`);

    const kpis = calculateRealKPIs(filteredCohort, pathologyFilter);
    const chartData = generateRealChartData(filteredCohort, filters, kpis.activity);

    console.log('Datos para tabla:', {
        total: filteredCohort.length,
        primero: filteredCohort[0] ? {
            ID_Paciente: filteredCohort[0].ID_Paciente || filteredCohort[0]._id,
            Nombre: filteredCohort[0].Nombre_Paciente || filteredCohort[0]._nombre,
            pathology: filteredCohort[0].pathology,
            BASDAI_Result: filteredCohort[0].BASDAI_Result,
            HAQ_Total: filteredCohort[0].HAQ_Total
        } : null
    });

    return { filteredCohort, kpis, chartData };
}
function getPoblationalData(filters = {}) {
    console.log('getPoblationalData llamado con filtros:', JSON.stringify(filters));

    // PRIMERO: intentar usar datos reales del Excel cargado
    if (appState.isLoaded && appState.db) {
        console.log('Base de datos cargada, obteniendo datos reales...');
        const realData = getRealPoblationalData(filters);
        console.log('Datos reales obtenidos:', realData.filteredCohort.length, 'registros');
        // Siempre devolver datos reales si la base está cargada (incluso si filteredCohort está vacío)
        return realData;
    }

    // FALLBACK: usar mock si está habilitado y la base de datos no está cargada
    if (typeof getMockPoblationalData === 'function') {
        console.log('Base de datos no cargada, intentando mock...');
        const mockData = getMockPoblationalData(filters);
        if (mockData && mockData.filteredCohort && mockData.filteredCohort.length > 0) {
            return mockData;
        }
    }

    // Estructura vacía como último recurso
    console.warn('No hay datos disponibles para el dashboard de estadísticas.');
    return {
        filteredCohort: [],
        kpis: calculateRealKPIs([], filters.pathology),
        chartData: {
            activity: { labels: ['Remisi\u00f3n', 'Baja', 'Moderada', 'Alta'], datasets: [{ data: [0, 0, 0, 0], backgroundColor: [nxColor('actividad-1'), nxColor('actividad-2'), nxColor('actividad-3'), nxColor('actividad-4')] }] },
            treatment: { labels: [], datasets: [{ data: [], backgroundColor: nxColor('serie-1') }] },
            comorbidity: { labels: [], datasets: [{ data: [] }] },
            correlation: { datasets: [] }
        }
    };
}





/**
 * Devuelve los tratamientos distintos de la cohorte de Estadísticas
 * (última visita por paciente en todas las patologías). Usa exactamente el
 * texto del registro (`_tratamiento`), sin partir texto libre, sin clasificar
 * y sin inferir nada.
 * @returns {Array} Array de strings ordenado con localeCompare('es').
 */
function getTreatmentFilterOptions() {
    if (!appState.isLoaded) return [];

    const latestPatients = cohorteEstadistica(['ESPA', 'APS', 'AR', 'LES', 'SJOGREN']);

    if (esPerfilR17()) {
        const porFila = evaluadorMedicacionR17().evaluarFilas(latestPatients);
        const identidades = new Map();
        latestPatients.forEach(record => {
            const resultado = porFila.get(record);
            if (!resultado || !resultado.evaluable || resultado.estado !== 'vigente') return;
            (resultado.identidades || []).forEach(identidad => {
                if (!identidad || !identidad.clave || !identidad.etiqueta) return;
                if (!identidades.has(identidad.clave)) identidades.set(identidad.clave, identidad.etiqueta);
            });
        });
        return [...identidades.values()].sort((x, y) => {
            const comparacion = x.localeCompare(y, 'es', { sensitivity: 'base' });
            return comparacion !== 0 ? comparacion : x.localeCompare(y, 'es');
        });
    }

    const seen = new Map();
    latestPatients.forEach(record => {
        const text = String(record._tratamiento || '').trim();
        const key = text.toLowerCase();
        if (!text || key === 'no' || key === 'no consta') return;
        if (!seen.has(key)) seen.set(key, text);
    });

    return [...seen.values()].sort((x, y) => x.localeCompare(y, 'es'));
}

// =====================================

// EXPOSICION AL NAMESPACE HUBTOOLS

// =====================================



// Exponer funciones al namespace global HubTools

if (typeof HubTools !== 'undefined') {

    HubTools.data.initDatabaseFromStorage = initDatabaseFromStorage;
    HubTools.data.loadDatabase = loadDatabase;
    HubTools.data.indiceR17 = () => sesionR17?.actual?.porCip || null;
    HubTools.data.perfilLibro = () => appState.db?.__reumaLibro;

    HubTools.data.getProfesionales = getProfesionales;

    HubTools.data.unirProfesionales = unirProfesionales;

    HubTools.data.getAllPatients = getAllPatients;

    HubTools.data.findPatientById = findPatientById;

    HubTools.data.getPatientHistory = getPatientHistory;

    HubTools.data.getPatientCIP = function(record) {
        if (HubTools.normalizer && HubTools.normalizer.getPatientCIP) {
            return HubTools.normalizer.getPatientCIP(record);
        }
        return (record?.CIP || record?.ID_Paciente || record?.idPaciente || '').toString().trim();
    };

    HubTools.data.cohortClassificationNotice = cohortClassificationNotice;
    HubTools.data.getPoblationalData = getPoblationalData;
    HubTools.data.recorrerVisitasCohorte = recorrerVisitasCohorte;

    HubTools.data.getTreatmentFilterOptions = getTreatmentFilterOptions;

    HubTools.data.loadProfessionalsData = function () {
        if (!appState.isLoaded || !appState.db.Profesionales) {
            return [];
        }
        return appState.db.Profesionales;
    };

    console.log('Módulo dataManager cargado.');

} else {

    console.error('Error: HubTools namespace no encontrado. Asegúrate de cargar hubTools.js primero.');

}

// Mantener compatibilidad mínima con scripts clásicos que leen estado global
if (typeof window !== 'undefined') {
    window.appState = appState;
}

// Autoinicializar desde sessionStorage al cargar el script
initDatabaseFromStorage();
