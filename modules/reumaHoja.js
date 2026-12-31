// Cada worker consume una hoja. El resultado tiene el formato compacto de REU-18E.
'use strict';
importScripts('../vendor/sheetjs/xlsx.full.min.js?v=0.20.3');
importScripts('reumaR17.js?v=cdad5ca39253');
importScripts('reumaZip.js?v=24cbde9c7983');
importScripts('reumaXml.js?v=689324a1bf85');

function compactarHoja(xml, hoja, sistema1904, compartidas) {
    const contrato = HubTools.reumaR17;
    const campos = contrato.cabeceras[hoja];
    const validos = new Set(campos);
    let nombres, fechas, cip, anterior = 0, canonico;
    const patrones = [], valores = [], filas = [], tipos = new Map(), indices = new Map();
    leerXmlR17(xml, (r, fila) => {
        if (r <= anterior) throw Error('Orden de filas');
        anterior = r;
        if (r === 1) {
            nombres = Array.from(fila);
            if (nombres.length !== campos.length || new Set(nombres).size !== campos.length ||
                nombres.some(n => !validos.has(n))) throw Error('Cabecera');
            fechas = nombres.map(n => contrato.esFecha.test(n));
            canonico = nombres.every((v,i) => v === campos[i]);
            cip = nombres.indexOf('ID_Paciente');
            return;
        }
        if (!nombres) throw Error('Falta cabecera');
        const posiciones = [], datos = [0];
        for (let c = 0; c < fila.length; c++) {
            let v = fila[c];
            if (v == null || v === '') continue;
            if (c >= nombres.length) throw Error('Columna adicional');
            if (fechas[c]) v = contrato.fechaCivil(XLSX, sistema1904, v);
            if (v == null || typeof v === 'object' || (typeof v === 'number' && !Number.isFinite(v)))
                throw Error('Dato inválido');
            posiciones.push(c);
            let indice = indices.get(v);
            if (indice === undefined) {
                indice = valores.push(v) - 1;
                indices.set(v, indice);
            }
            datos.push(indice);
        }
        if (!posiciones.length) return;
        if (typeof fila[cip] !== 'string' || !fila[cip].trim()) throw Error('CIP inválido');
        const clave = posiciones.join(',');
        if (!tipos.has(clave)) tipos.set(clave, patrones.push(posiciones) - 1);
        datos[0] = tipos.get(clave);
        filas.push(datos);
        if (filas.length % 2500 === 0) postMessage({ avance: filas.length });
    }, compartidas);
    if (!nombres) throw Error('Hoja sin cabecera');
    return { canonico, cuenta: filas.length, json: JSON.stringify({ nombres, patrones, valores, filas }) };
}

self.onmessage = async ({ data }) => {
    try {
        const xml = await textoZipR17(data.entrada);
        postMessage(compactarHoja(xml, data.hoja, data.sistema1904, data.compartidas));
    } catch { postMessage({ compatible: true }); }
};
