// La página contenedora solo vive en esta pestaña. Las vistas hijas comparten el
// índice en RAM. La copia gzip en sessionStorage permite recuperar una recarga.
(() => {
    'use strict';
    if (window.parent !== window) return;
    const acceso = document.getElementById('progresoR17');
    const aviso = acceso || document.querySelector('output');
    const vista = document.querySelector('iframe');
    const clave = 'hubClinicoDB';
    const lector = new URL('reumaWorker.js?v=f387942fada7', document.currentScript.src);
    let actual = null, tarea = null;
    const mostrar = texto => {
        aviso.textContent = texto;
        if (acceso) {
            for (const id of ['r17Demo', 'gateLoadBtn']) document.getElementById(id).disabled = !!texto;
            if (document.getElementById('sessionGate').classList.contains('hidden') && texto)
                document.getElementById('dbStatusLabel').textContent = texto;
        }
    };
    function preparar(json) {
        const db = JSON.parse(json), contrato = HubTools.reumaR17;
        if (db.formatoSesion !== 'r17-1' || db.__reumaLibro.version !== contrato.version)
            throw Error('Sesión incompatible');
        const porCip = new Map(), detalles = new WeakMap(), indices = new Map();
        for (const hoja of ['ESPA', 'APS', 'AR', 'LES', 'SJOGREN']) {
            const { nombres, patrones, valores, filas } = db[hoja];
            const validas = new Set(contrato.cabeceras[hoja]);
            const plantillas = patrones.map(indices => {
                const campos = indices.map(i => nombres[i]);
                if (campos.some(k => !validas.has(k)) || campos.length !== new Set(campos).size)
                    throw Error('Columnas incompatibles');
                return { campos, posiciones: ['ID_Paciente', 'Nombre_Paciente', 'Fecha_Visita',
                    'Diagnostico_Primario', 'Acto_ID'].map(k => campos.indexOf(k) + 1) };
            });
            const indice = new Map();
            indices.set(hoja, indice);
            db[hoja] = filas.map(datos => {
                const { campos, posiciones } = plantillas[datos[0]];
                if (campos.length + 1 !== datos.length) throw Error('Fila incompleta');
                const [id, nombre, fecha, dx, acto] = posiciones.map(i => i ? valores[datos[i]] : '');
                if (typeof id !== 'string' || !id.trim()) throw Error('CIP inválido');
                const ref = { ID_Paciente: id, Nombre_Paciente: nombre, Fecha_Visita: fecha,
                    Diagnostico_Primario: dx, Acto_ID: acto };
                detalles.set(ref, { datos, campos, valores });
                if (!porCip.has(id)) porCip.set(id, ref);
                if (!indice.has(id)) indice.set(id, []);
                indice.get(id).push(ref);
                return ref;
            });
        }
        delete db.formatoSesion;
        function leer(ref) {
            const { campos, valores, datos } = detalles.get(ref);
            const fila = {};
            for (let i = 0; i < campos.length; i++) fila[campos[i]] = valores[datos[i + 1]];
            return fila;
        }
        // REU-22: solo las columnas pedidas, sin reconstruir la fila ancha.
        const selecciones = new WeakMap();
        function proyectar(hoja, cip, columnas) {
            let porPatron = selecciones.get(columnas);
            if (!porPatron) selecciones.set(columnas, porPatron = new Map());
            return (indices.get(hoja)?.get(cip) || []).map(ref => {
                const { campos, valores, datos } = detalles.get(ref);
                let pares = porPatron.get(campos);
                if (!pares) porPatron.set(campos, pares = campos.flatMap((c, i) => columnas.has(c) ? [[c, i + 1]] : []));
                const fila = {};
                for (const [campo, i] of pares) fila[campo] = valores[datos[i]];
                return fila;
            });
        }
        return { db, porCip, leer, proyectar, visitas: (hoja, cip) => (indices.get(hoja)?.get(cip) || []).map(leer) };
    }
    // Solo se interpretan en la página los descriptores pequeños del libro.
    // La relación del libro decide qué fichero corresponde a cada patología.
    function metadatos({ libro, relaciones }) {
        function xml(texto, raiz) {
            if (/<!DOCTYPE/i.test(texto)) throw Error('XML no soportado');
            const doc = new DOMParser().parseFromString(texto, 'application/xml');
            if (doc.documentElement.localName !== raiz || doc.getElementsByTagName('parsererror').length)
                throw Error('Descriptor no reconocido');
            return doc;
        }
        const doc = xml(libro, 'workbook');
        const rel = xml(relaciones, 'Relationships');
        const rutas = new Map(), hojas = Object.create(null);
        for (const n of rel.getElementsByTagNameNS('*', 'Relationship')) {
            if (!n.getAttribute('Type')?.endsWith('/worksheet')) continue;
            const id = n.getAttribute('Id'), ruta = n.getAttribute('Target');
            if (!id || rutas.has(id) || n.hasAttribute('TargetMode') ||
                !/^(?:\/xl\/)?worksheets\/sheet\d+\.xml$/.test(ruta)) throw Error('Relación incompatible');
            rutas.set(id, ruta.startsWith('/') ? ruta.slice(1) : 'xl/' + ruta);
        }
        for (const n of doc.getElementsByTagNameNS('*', 'sheet')) {
            const id = n.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
            const nombre = n.getAttribute('name');
            if (!rutas.has(id) || hojas[nombre]) throw Error('Hoja ambigua');
            hojas[nombre] = rutas.get(id);
            rutas.delete(id);
        }
        if (new Set(Object.values(hojas)).size !== Object.keys(hojas).length) throw Error('Hoja repetida');
        const fecha = doc.getElementsByTagNameNS('*', 'workbookPr')[0]?.getAttribute('date1904');
        if (fecha && !/^(0|1|true|false)$/i.test(fecha)) throw Error('Fecha incompatible');
        return { hojas, sistema1904: /^(1|true)$/i.test(fecha) };
    }
    function cargar(file) {
        if (tarea) return Promise.reject(Error('Espera a que termine la carga.'));
        mostrar('Leyendo el XLSX en esta pestaña…');
        return new Promise((resolve, reject) => {
            tarea = new Worker(lector);
            tarea.onerror = () => reject(Error('No se pudo completar la lectura del libro.'));
            tarea.onmessage = ({ data }) => {
                if (data.descriptores) {
                    try { tarea.postMessage({ plano: metadatos(data.descriptores) }); }
                    catch { tarea.postMessage({ plano: null }); }
                    return;
                }
                if (data.estado) return mostrar(data.estado);
                if (data.error) return reject(Error(data.error));
                if (data.copia.length > 4096 * 1024)
                    return reject(Error('El libro completo supera el espacio temporal de la pestaña. No se ha sustituido la sesión.'));
                try {
                    const candidato = preparar(data.json);
                    const hora = Date.now(), fecha = clave + '_loadTime', anterior = sessionStorage.getItem(fecha);
                    try {
                        sessionStorage.setItem(fecha, String(hora));
                        sessionStorage.setItem(clave, data.copia);
                    } catch {
                        if (anterior === null) sessionStorage.removeItem(fecha);
                        else sessionStorage.setItem(fecha, anterior);
                        throw Error('Espacio insuficiente para el libro completo. No se ha sustituido la sesión.');
                    }
                    sessionStorage.removeItem(clave + '_limited');
                    actual = candidato;
                    resolve(actual.db);
                } catch (e) { reject(e); }
            };
            tarea.postMessage(file);
        }).finally(() => { tarea?.terminate(); tarea = null; mostrar(''); });
    }
    if (acceso) {
        // La portada abre directamente los libros grandes. Tras elegir profesional
        // la página de sesión recupera la copia ya comprobada, sin releer el archivo.
        window.abrirVolumenR17 = cargar;
        return;
    }
    window.sesionReuma = { cargar, get actual() { return actual; } };
    window.addEventListener('storage', e => {
        if (e.key === null || (e.key === clave && !e.newValue)) {
            actual = null;
            tarea?.terminate();
            tarea = null;
            mostrar('');
        }
    });
    async function inicio() {
        const copia = sessionStorage.getItem(clave);
        if (copia?.startsWith('R17E.')) {
            const bytes = Uint8Array.from(atob(copia.slice(5)), c => c.charCodeAt(0));
            const flujo = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
            actual = preparar(await new Response(flujo).text());
        }
        mostrar('');
        vista.src = '../../reuma_index.html';
    }
    inicio().catch(() => {
        mostrar('');
        vista.hidden = true;
        document.getElementById('recuperacion').hidden = false;
    });
})();
