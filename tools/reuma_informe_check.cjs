// Ejecutar desde la raíz con node tools/reuma_informe_check.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Informe = require('../modules/reumaInforme.js');

function crearNodo(tag) {
    return {
        tagName: tag.toUpperCase(),
        atributos: {},
        hijos: [],
        _texto: '',
        setAttribute(clave, valor) { this.atributos[clave] = String(valor); },
        getAttribute(clave) {
            return Object.prototype.hasOwnProperty.call(this.atributos, clave) ? this.atributos[clave] : null;
        },
        appendChild(hijo) { this.hijos.push(hijo); hijo.padre = this; return hijo; },
        removeChild(hijo) {
            const i = this.hijos.indexOf(hijo);
            if (i >= 0) this.hijos.splice(i, 1);
            hijo.padre = null;
            return hijo;
        },
        get firstChild() { return this.hijos[0] || null; },
        get children() { return this.hijos; },
        set textContent(valor) { this.hijos = []; this._texto = String(valor); },
        get textContent() {
            if (this.hijos.length) return this.hijos.map(hijo => hijo.textContent).join('');
            return this._texto;
        }
    };
}

function contenedor() {
    const doc = { createElement: tag => crearNodo(tag) };
    const c = crearNodo('div');
    c.ownerDocument = doc;
    return c;
}

function todos(nodo, pred, salida = []) {
    if (pred(nodo)) salida.push(nodo);
    for (const hijo of nodo.hijos) todos(hijo, pred, salida);
    return salida;
}
const porEtiqueta = (nodo, tag) => todos(nodo, x => x.tagName === tag.toUpperCase());
const porClase = (nodo, clase) => todos(nodo, x => {
    const cls = x.getAttribute('class');
    return !!cls && cls.split(/\s+/).includes(clase);
});

const modelo = {
    generado: '2026-12-30',
    patologia: 'EspA',
    periodo: { desde: '2025-01-01', hasta: '2026-12-30' },
    filtros: [{ etiqueta: 'Patología', valor: 'EspA' }],
    criterio: 'Pacientes con al menos una visita en el periodo',
    disponibilidad: 'ok',
    pacientes: 0,
    resumen: [
        { etiqueta: 'Pacientes', valor: 0, detalle: 'de 0 elegibles' },
        { etiqueta: 'Media sin datos', valor: null, detalle: null }
    ],
    evolucion: [{
        patologia: 'EspA',
        instrumento: { id: 'basdai', nombre: 'BASDAI', unidad: '0-10', tipo: 'numero' },
        periodo: { desde: '2025-02-01', hasta: '2026-01-15' },
        intervalo: 'trimestre',
        pacientes: 3,
        conMedicion: 2,
        mediciones: 0,
        puntos: [
            { etiqueta: '2025 T1', n: 0, media: null },
            { etiqueta: '2025 T2', n: 2, media: 0 }
        ],
        pareada: { elegibles: 3, n: 1, mediaInicial: null, mediaFinal: 0 }
    }],
    tratamientos: { etiquetas: ['Metotrexato', 'Anti-TNF'], valores: [0, null], unidad: 'pacientes' },
    seguimiento: [{
        patologia: 'espa',
        patologiaTexto: 'EspA',
        fechaReferencia: '2026-12-30',
        elegibles: 3,
        instrumentos: [{
            id: 'basdai', nombre: 'BASDAI', categoria: 'actividad', plazoMeses: 6,
            actualizado: 0, vencido: 1, sinMedicion: null, historialInsuficiente: 2,
            noEvaluable: 1, cobertura: null
        }]
    }]
};

// Pintar completo con DOM mínimo propio.
const c = contenedor();
const raiz = Informe.pintar(c, modelo);
assert.equal(raiz.getAttribute('data-nx-informe'), 'reuma');
assert.equal(porEtiqueta(c, 'h1').length, 1);
assert.equal(porEtiqueta(c, 'h1')[0].textContent, 'Informe de servicio · Reumatología');
assert.equal(porEtiqueta(c, 'button').length, 0, 'el informe no pone botones');

const cabecera = c.textContent;
assert.ok(cabecera.includes('30/12/2026'));
assert.ok(cabecera.includes('01/01/2025 – 30/12/2026'));
assert.ok(cabecera.includes('Patología: EspA'));
assert.ok(cabecera.includes('Pacientes con al menos una visita en el periodo'));
assert.ok(cabecera.includes('Disponibilidad: datos disponibles'));
assert.equal(porClase(c, 'nx-informe__disponibilidad')[0].getAttribute('data-disponibilidad'), 'ok');

// Ceros visibles; null como «Sin datos», nunca 0.
const valoresKpi = porClase(c, 'nx-cifra__valor').map(n => n.textContent);
assert.deepEqual(valoresKpi, ['0', 'Sin datos']);
const detallesKpi = porClase(c, 'nx-cifra__detalle').map(n => n.textContent);
assert.deepEqual(detallesKpi, ['de 0 elegibles', 'Sin datos']);
const datosCabecera = porClase(c, 'nx-datos')[0];
const ddCabecera = porEtiqueta(datosCabecera, 'dd').map(n => n.textContent);
assert.equal(ddCabecera[5], '0', '0 pacientes se muestra como 0');

// Evolución: huecos, comparación primera-última y texto sin juicio de mejoría.
const textoInforme = c.textContent;
assert.ok(textoInforme.includes('Sin mediciones'));
assert.ok(textoInforme.includes('composición variable'));
assert.ok(textoInforme.includes('mismas personas en ambos extremos'));
assert.ok(!/mejor[ií]/i.test(textoInforme), 'no afirma mejoría');
assert.ok(textoInforme.includes('Comparación primera–última'));
assert.ok(porEtiqueta(c, 'h2').map(n => n.textContent).includes('Evolución'));

const tablas = porEtiqueta(c, 'table');
assert.ok(tablas.length >= 3);
for (const t of tablas) {
    assert.ok(porEtiqueta(t, 'caption').length === 1, 'toda tabla lleva caption');
    const cabeceras = porEtiqueta(t, 'th').filter(th => th.getAttribute('scope') === 'col');
    assert.ok(cabeceras.length > 0, 'cabeceras con scope=col');
}
const tablaEvolucion = tablas.find(t => t.textContent.includes('Serie por intervalo'));
assert.ok(tablaEvolucion);
const filasEvo = porEtiqueta(tablaEvolucion, 'tbody')[0].children;
assert.deepEqual(porEtiqueta(filasEvo[0], 'td').map(n => n.textContent), ['0', 'Sin mediciones']);
assert.deepEqual(porEtiqueta(filasEvo[1], 'td').map(n => n.textContent), ['2', '0']);
assert.equal(porEtiqueta(filasEvo[0], 'th')[0].getAttribute('scope'), 'row');
const pareada = porClase(c, 'nx-informe__pareada')[0];
assert.deepEqual(porEtiqueta(pareada, 'dd').map(n => n.textContent), ['3', '1', 'Sin datos', '0']);

// Tratamientos: 0 se muestra, null es «Sin datos».
const tablaTrat = tablas.find(t => t.textContent.includes('Tratamientos · Pacientes'));
assert.ok(tablaTrat);
const filasTrat = porEtiqueta(tablaTrat, 'tbody')[0].children;
assert.deepEqual(porEtiqueta(filasTrat[0], 'td').map(n => n.textContent), ['0']);
assert.deepEqual(porEtiqueta(filasTrat[1], 'td').map(n => n.textContent), ['Sin datos']);

// Seguimiento: todos los estados, N y % con null como «Sin datos».
const tablaSeg = tablas.find(t => t.textContent.includes('Seguimiento por instrumento') && t.textContent.includes('BASDAI'));
assert.ok(tablaSeg);
const cabSeg = porEtiqueta(tablaSeg, 'thead')[0].textContent;
for (const etiqueta of ['Actualizado', 'Vencido', 'Sin medición', 'Historial insuficiente', 'No evaluable', 'N', '%']) {
    assert.ok(cabSeg.includes(etiqueta), 'cabecera ' + etiqueta);
}
const filaSeg = porEtiqueta(tablaSeg, 'tbody')[0].children[0];
assert.equal(porEtiqueta(filaSeg, 'th')[0].textContent, 'BASDAI');
assert.deepEqual(porEtiqueta(filaSeg, 'td').map(n => n.textContent), ['0', '1', 'Sin datos', '2', '1', '3', 'Sin datos']);

// Límites.
assert.ok(textoInforme.includes('Datos sintéticos de demostración'));
assert.ok(textoInforme.includes('La referencia de seguimiento es hoy'));

// unavailable y error visibles; secciones vacías con mensaje.
const c2 = contenedor();
Informe.pintar(c2, {
    ...modelo,
    disponibilidad: 'unavailable',
    filtros: [],
    resumen: [],
    evolucion: [],
    tratamientos: { etiquetas: [], valores: [] },
    seguimiento: []
});
assert.equal(porClase(c2, 'nx-informe__disponibilidad')[0].getAttribute('data-disponibilidad'), 'unavailable');
assert.ok(c2.textContent.includes('no disponible'));
assert.ok(c2.textContent.includes('Sin filtros'));
assert.ok(c2.textContent.includes('Sin datos de resumen'));
assert.ok(c2.textContent.includes('Sin datos de evolución'));
assert.ok(c2.textContent.includes('Sin datos de tratamientos'));
assert.ok(c2.textContent.includes('Sin datos de seguimiento'));
assert.equal(porEtiqueta(c2, 'table').length, 0, 'sin tablas cuando todo está vacío');
assert.equal(porEtiqueta(c2, 'button').length, 0);

const c3 = contenedor();
Informe.pintar(c3, { ...modelo, disponibilidad: 'error' });
assert.equal(porClase(c3, 'nx-informe__disponibilidad')[0].getAttribute('data-disponibilidad'), 'error');
assert.ok(c3.textContent.includes('error al obtener los datos'));

// Sin innerHTML con datos y CSS de impresión aislado por la clase del body.
const fuenteModulo = fs.readFileSync(path.join(__dirname, '../modules/reumaInforme.js'), 'utf8');
assert.ok(!/\.\s*innerHTML\b/.test(fuenteModulo), 'el módulo no usa innerHTML');
const css = fs.readFileSync(path.join(__dirname, '../css/reumaInforme.css'), 'utf8');
assert.ok(css.includes('@media print'));
assert.ok(css.includes('body.nx-imprimiendo-informe .nx-informe'));

console.log('reuma_informe_check OK');

// REU-22E: la vista visual conserva los valores del modelo y no muestra barras para ausencias.
const visual = contenedor();
Informe.pintar(visual, {
    ...modelo,
    indicadores: [{ patologia: 'EspA', pacientes: 3, tarjetas: [
        { titulo: 'BASFI', valor: '0', detalle: '1 de 3', criterio: '0–10' }
    ] }],
    evolucion: [{ ...modelo.evolucion[0], pareada: { elegibles: 3, n: 1, mediaInicial: 4, mediaFinal: 0 } }],
    seguimiento: [{ ...modelo.seguimiento[0], instrumentos: [
        { ...modelo.seguimiento[0].instrumentos[0], cobertura: 0 },
        { ...modelo.seguimiento[0].instrumentos[0], cobertura: null }
    ] }]
});
assert.equal(porClase(visual, 'nx-informe__indicadores').length, 1);
const barras = porEtiqueta(visual, 'progress');
assert.deepEqual(barras.map(b => b.getAttribute('value')), ['4', '0', '0']);
assert.equal(porClase(visual, 'nx-informe__comparacion').length, 1);

// REU-22F: medicación vigente con cobertura, innovadores y tres familias equivalentes a pantalla.
const medicadas = contenedor();
Informe.pintar(medicadas, {
    ...modelo,
    medicacion: {
        coberturaTexto: 'A fecha de hoy (30/12/2026) · 7 de 8 fichas evaluables · 1 sin información',
        motivosDetalle: ['1 sin historial de episodios (no consta)'],
        total: 8,
        evaluables: 7,
        sinInformacion: 1,
        innovadores: { etiquetas: ['Adalimumab', 'Upadacitinib'], valores: [2, 1], max: 8, mensaje: '' },
        familias: {
            filas: [
                { etiqueta: 'Sistémicos', valor: 4, porcentaje: 30.8 },
                { etiqueta: 'FAME convencionales (familia FAME registrada)', valor: 4, porcentaje: 30.8 },
                { etiqueta: 'Biológicos / terapias dirigidas (familia registrada)', valor: 5, porcentaje: 38.5 }
            ],
            totalPares: 13,
            localesFuera: 1,
            mensaje: ''
        }
    }
});
const textoMed = medicadas.textContent;
assert.ok(textoMed.includes('Medicación vigente'));
assert.ok(textoMed.includes('7 de 8 fichas evaluables'));
assert.ok(textoMed.includes('Adalimumab') && textoMed.includes('Upadacitinib'));
assert.ok(textoMed.includes('13 fármacos-ficha') && textoMed.includes('30,8 %') && textoMed.includes('38,5 %'));
assert.ok(textoMed.includes('1 fármaco local queda fuera de esta composición'));
assert.ok(!textoMed.includes('Tratamientos · Pacientes'), 'el informe nuevo no usa la tabla antigua de tratamientos');
assert.equal(porEtiqueta(medicadas, 'progress').filter(p => p.getAttribute('max') === '8').length, 2);
assert.equal(porEtiqueta(medicadas, 'table').length, 3);
