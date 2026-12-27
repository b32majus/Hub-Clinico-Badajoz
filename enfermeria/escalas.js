(function(root){
    var MDHAQ_ITEMS = [
        { item: 'a', texto: 'a. ¿Vestirse solo/a, incluyendo abrocharse botones y atarse los zapatos' },
        { item: 'b', texto: 'b. ¿Acostarse y levantarse de la cama' },
        { item: 'c', texto: 'c. ¿Levantar un vaso o taza llena hasta la boca' },
        { item: 'd', texto: 'd. ¿Caminar en terreno llano en exteriores' },
        { item: 'e', texto: 'e. ¿Lavarse y secarse todo el cuerpo' },
        { item: 'f', texto: 'f. ¿Agacharse a recoger ropa del suelo' },
        { item: 'g', texto: 'g. ¿Abrir y cerrar grifos' },
        { item: 'h', texto: 'h. ¿Entrar y salir de un coche, autobús, tren o avión' },
        { item: 'i', texto: 'i. ¿Caminar 3 km si lo desea' },
        { item: 'j', texto: 'j. ¿Participar en deportes y juegos como desee' }
    ];
    var MDHAQ_LEYENDA = '0 = Sin dificultad | 1 = Con alguna dificultad | 2 = Con mucha dificultad | 3 = Incapaz';

    const mdhaqIds = Object.freeze(MDHAQ_ITEMS.map(q => 'mdhaq' + q.item.toUpperCase()));
    function fnRaw(answers) {
        if (!Array.isArray(answers) || answers.length !== MDHAQ_ITEMS.length) return '';
        let sum = 0;
        for (const q of MDHAQ_ITEMS) {
            const answer = answers.find(a => a && a.item === q.item);
            if (!answer || !['number','string'].includes(typeof answer.score) ||
                !/^[0-3]$/.test(String(answer.score))) return '';
            sum += Number(answer.score);
        }
        return sum;
    }

    function pintarMdhaq(contenedor, prefijo) {
        if (!contenedor || contenedor.children.length > 0) return;
        var reuma = !prefijo;
        var legend = contenedor.previousElementSibling;
        if (legend && legend.hasAttribute('data-mdhaq-leyenda')) legend.textContent = MDHAQ_LEYENDA;
        var wrapper = reuma ? contenedor : document.createElement('div');
        if (!reuma) wrapper.className = 'nx-formulario';
        MDHAQ_ITEMS.forEach(function (item) {
            var letra = item.item.toUpperCase();
            var campo = document.createElement('div');
            campo.className = reuma ? 'mdhaq-item' : 'nx-campo';
            var label = document.createElement('label');
            if (!reuma) label.className = 'nx-campo__etiqueta';
            label.setAttribute('for', (reuma ? 'mdhaq' : prefijo + 'Mdhaq') + letra);
            label.textContent = item.texto;
            var select = document.createElement('select');
            select.className = reuma ? 'mdhaq-select nx-campo__control' : 'nx-campo__control';
            select.id = (reuma ? 'mdhaq' : prefijo + 'Mdhaq') + letra;
            var vacio = document.createElement('option');
            vacio.value = '';
            vacio.textContent = '—';
            select.appendChild(vacio);
            ['0', '1', '2', '3'].forEach(function (valor) {
                var option = document.createElement('option');
                option.value = valor;
                option.textContent = valor;
                select.appendChild(option);
            });
            campo.appendChild(label);
            campo.appendChild(select);
            wrapper.appendChild(campo);
        });
        if (!reuma) contenedor.appendChild(wrapper);
    }
    const eva = Object.freeze({
        min: 0, max: 10,
        enteros: Object.freeze(Array.from({ length: 11 }, (_, i) => String(i))),
        configurar(control) {
            if (!control) return;
            control.min = String(this.min);
            control.max = String(this.max);
            control.step = control.type === 'range' ? '1' : '0.1';
        }
    });
    root.NexusCuestionarios = Object.freeze({
        eva,
        mdhaq: Object.freeze({ ids: mdhaqIds, fnRaw, items: MDHAQ_ITEMS, leyenda: MDHAQ_LEYENDA, pintar: pintarMdhaq }),
});})(globalThis);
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
function hasAllValues(values) {
    return values.every(value => value !== undefined && value !== null && value !== '');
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
function calcularESSPRI(datos) {
    const rawValues = [datos?.esspriSequedad, datos?.esspriDolor, datos?.esspriFatiga];
    if (!hasAllValues(rawValues)) return '';

    const sequedad = parseNumberInRange(datos.esspriSequedad, 0, 10);
    const dolor = parseNumberInRange(datos.esspriDolor, 0, 10);
    const fatiga = parseNumberInRange(datos.esspriFatiga, 0, 10);
    if (!allFinite([sequedad, dolor, fatiga])) return '';

    return formatFixed(calculateMean([sequedad, dolor, fatiga]), 2);
}
function countPresentValues(values) {
    return values.filter(value => value !== undefined && value !== null && value !== '').length;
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
// Confirmación sincrónica compartida por los cambios de paciente.
(function (root) {
    'use strict';
    root.NexusConfirmarDescarte = function () {
        return root.confirm('¿Cambiar de paciente? Aceptar descarta los datos sin guardar de la ficha actual. Cancelar permite seguir trabajando con ella.');
    };
})(window);
