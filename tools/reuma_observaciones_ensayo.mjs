// REU-06 · Banco de contrato. No se carga en páginas ni habilita captura o exportación clínica.
export const version = 'reuma-observaciones/ensayo-1';
const definiciones = {
    'acto.id': null, 'acto.paciente': null, 'acto.tipo': null, 'acto.fecha': null,
    'acto.centro': null, 'acto.patologia': null, 'acto.version': null,
    'muestra.id': null, 'muestra.tipo': null, 'muestra.hora': null, 'muestra.laboratorio': null,
    'resultado.id': null, 'resultado.analito': null, 'resultado.metodo': null,
    'resultado.comparador': null, 'resultado.original': null, 'resultado.unidad': null,
    'resultado.estado': null, 'resultado.intervalo': null,
    'sangre.fecha': null, 'sangre.vsg': 'mm/h', 'sangre.pcr': 'mg/L|mg/dL',
    'sangre.hb': 'g/dL', 'sangre.leucocitos': '/µL', 'sangre.plaquetas': '/µL',
    'sangre.colesterol_total': 'mg/dL', 'sangre.trigliceridos': 'mg/dL',
    'sangre.hallazgos': null, 'sangre.creatinina': 'mg/dL', 'sangre.filtrado': 'mL/min/1,73 m²',
    'orina.fecha': null, 'orina.metodo': null, 'orina.proteinas_24h': 'mg/24 h',
    'orina.proteinas_creatinina': 'mg/g|mg/mmol|g/g', 'orina.sedimento': null,
    'escala.nombre': null, 'escala.version': null, 'escala.informante': null,
    'escala.periodo': null, 'escala.item': null, 'escala.respuesta': null,
    'exploracion.articulacion': null, 'exploracion.lado': null,
    'exploracion.atributo': null, 'exploracion.valor': null
};
export const campos = Object.entries(definiciones).map(([clave, unidad]) => ({
    clave, unidad, visita: 'PV/SEG', destino: clave.split('.')[0],
    tipo: unidad ? 'numero' : clave.endsWith('.fecha') ? 'fecha'
        : /hallazgos|sedimento/.test(clave) ? 'seleccionMultiple' : 'literal',
    ausencia: ['sin dato','desconocido','no realizado','pendiente','no aplicable']
}));

// No usar la fecha como identificador, ni reemplazar un resultado discrepante.
export function conciliar(filas) {
    const unicos = new Map(), conflictos = [];
    for (const fila of filas) {
        const { paciente, muestra, id, acto, ...datos } = fila;
        if (![paciente,muestra,id,acto].every(Boolean)) throw Error('Referencia incompleta');
        const clave = JSON.stringify([paciente,muestra,id]);
        const previa = unicos.get(clave);
        if (!previa) unicos.set(clave, { paciente, muestra, id, datos, actos: new Set([acto]) });
        else if (Object.keys({...previa.datos,...datos}).some(k => previa.datos[k] !== datos[k]))
            conflictos.push({ previa, fila });
        else previa.actos.add(acto);
    }
    const dudosas = new Set(conflictos.map(c => c.previa));
    return { resultados: [...unicos.values()].filter(r => !dudosas.has(r)), conflictos };
}
export function pcrMgL(r) {
    if (r.analito !== 'sangre.pcr' || r.comparador !== '=' || r.estado !== 'disponible' ||
        !/^\d+([.,]\d+)?$/.test(String(r.original))) return null;
    const n = Number(String(r.original).replace(',', '.'));
    const valor = r.unidad === 'mg/dL' ? n * 10 : r.unidad === 'mg/L' ? n : null;
    return Number.isFinite(valor) ? valor : null;
}
export function cambiarMetodo(actual, metodo) {
    if (actual.metodo === metodo) return actual;
    const { proteinas_24h, proteinas_creatinina, unidad, comparador, ...resto } = actual;
    return { ...resto, metodo };
}
export function seleccionar(lista, codigo) {
    const excluye = c => ['sin_hallazgos','no_realizado'].includes(c);
    if (lista.includes(codigo)) return lista.filter(c => c !== codigo);
    return excluye(codigo) ? [codigo] : [...lista.filter(c => !excluye(c)), codigo];
}
