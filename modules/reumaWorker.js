// Lectura local en un worker efímero. Nunca se envía el libro a un servidor.
importScripts('../vendor/sheetjs/xlsx.full.min.js?v=0.20.3');
importScripts('reumaR17.js?v=cdad5ca39253');
importScripts('reumaZip.js?v=24cbde9c7983');
importScripts('reumaXml.js?v=689324a1bf85');
importScripts('reumaSesion.js?v=fe62c0782199');

async function abrirNativo(file) {
    const entradas = await abrirZipR17(file);
    const leer = ruta => textoZipR17(entradas[ruta]);
    const libro = await leer('xl/workbook.xml');
    const relaciones = await leer('xl/_rels/workbook.xml.rels');
    const plano = await new Promise(resolve => {
        self.addEventListener('message', e => resolve(e.data.plano), { once: true });
        postMessage({ descriptores: { libro, relaciones } });
    });
    if (!plano) throw Error('Se requiere el lector compatible');
    const { hojas, sistema1904 } = plano;
    const compartidas = [];
    if (entradas['xl/sharedStrings.xml']) {
        const xml = await leer('xl/sharedStrings.xml');
        const items = /<si>\s*<t(?: xml:space="preserve")?>([^<]*)<\/t>\s*<\/si>/g;
        if (/<!|_x[\da-f]{4}_|&#/i.test(xml)) throw Error('Texto complejo');
        for (const [,texto] of xml.matchAll(items)) {
            const entidades = {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"};
            if (/&(?!(?:amp|lt|gt|quot|apos);)/.test(texto)) throw Error('Entidad no reconocida');
            compartidas.push(texto.replace(/&(amp|lt|gt|quot|apos);/g, (_, nombre) => entidades[nombre]));
        }
        if (compartidas.length !== (xml.match(/<si\b/g) || []).length) throw Error('Texto enriquecido');
    }
    const profesionales = [];
    if (hojas.Profesionales) {
        leerXmlR17(await leer(hojas.Profesionales), (r, fila) => { profesionales[r-1] = fila; }, compartidas);
    }
    const Profesionales = profesionalesR17(XLSX.utils.sheet_to_json(XLSX.utils.aoa_to_sheet(profesionales)));
    const contrato = HubTools.reumaR17;
    const cola = contrato.hojas.map(hoja => ({ hoja, entrada: entradas[hojas[hoja]] }))
        .sort((a,b) => b.entrada.size - a.entrada.size);
    const terminadas = {}, canonico = {}, activos = new Set(), avances = new Map();
    function progreso(hoja, cuenta) {
        avances.set(hoja, cuenta);
        const n = [...avances.values()].reduce((a,b) => a+b, 0);
        postMessage({ estado: n.toLocaleString('es-ES') + ' visitas leídas · ' +
            Object.keys(terminadas).length + ' de 5 hojas comprobadas' });
    }
    async function procesar() {
        const w = new Worker('reumaHoja.js?v=24937bdae6ca');
        activos.add(w);
        while (cola.length) {
            const { hoja, entrada } = cola.shift();
            const resultado = await new Promise((resolve,reject) => {
                w.onerror = reject;
                w.onmessage = ({ data }) => {
                    if (data.compatible) return reject(Error('Formato no disponible'));
                    if (data.avance) return progreso(hoja, data.avance);
                    resolve(data);
                };
                w.postMessage({ hoja, entrada, sistema1904, compartidas });
            });
            terminadas[hoja] = resultado.json;
            canonico[hoja] = resultado.canonico;
            progreso(hoja, resultado.cuenta);
        }
    }
    try {
        const limite = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 3) - 1));
        await Promise.all(Array.from({ length: limite }, procesar));
    } finally { activos.forEach(w => w.terminate()); }
    const meta = { Profesionales, formatoSesion:'r17-1', __reumaLibro: { version: contrato.version,
        canonico, carga: crypto.getRandomValues(new Uint32Array(4)).join('-') } };
    return JSON.stringify(meta).slice(0,-1) + ',' +
        contrato.hojas.map(h => JSON.stringify(h) + ':' + terminadas[h]).join(',') + '}';
}

async function abrirCompatible(file) {
        const libro = XLSX.read(await file.arrayBuffer(), {
            dense: true, cellText: false, cellHTML: false, cellFormula: true
        });
        const contrato = HubTools.reumaR17;
        postMessage({ estado: 'Comprobando las cinco hojas…' });
        const perfil = contrato.inspeccionar(XLSX, libro, { disperso: true });
        if (perfil.error) throw Error(perfil.error);
        const profesionales = libro.Sheets.Profesionales;
        postMessage({ estado: 'Preparando el índice y la copia temporal…' });
        const db = { ...perfil.filas, __reumaLibro: { version: contrato.version, canonico: perfil.canonico,
            carga: crypto.getRandomValues(new Uint32Array(4)).join('-') },
            Profesionales: profesionalesR17(profesionales ? XLSX.utils.sheet_to_json(profesionales) : []) };
        return serializarR17(db, contrato);
}

self.onmessage = async ({ data: file }) => {
    if (!(file instanceof Blob)) return;
    try {
        let json;
        try {
            json = await abrirNativo(file);
        } catch {
            postMessage({ estado: 'Comprobando el libro completo con el lector compatible…' });
            json = await abrirCompatible(file);
        }
        postMessage({ estado: 'Preparando el índice y la copia temporal…' });
        const flujo = new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'));
        const bytes = new Uint8Array(await new Response(flujo).arrayBuffer());
        let bin = '';
        for (let i = 0; i < bytes.length; i += 32768)
            bin += String.fromCharCode(...bytes.subarray(i, i + 32768));
        postMessage({ json, copia: 'R17E.' + btoa(bin) });
    } catch (e) {
        if (e.message?.startsWith('R17 ·')) return postMessage({ error: e.message });
        postMessage({ error: 'No se pudo leer el libro R17 completo. Revisa el archivo.' });
    }
};
