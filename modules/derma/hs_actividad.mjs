// HS · DermaNEXus. Una única exploración clínica, sin valores de ecografía.
import { calcularIHS4 } from './ihs4.mjs';
export const zonas = Object.freeze([
    'Axila · Derecha',
    'Axila · Izquierda',
    'Ingle · Derecha',
    'Ingle · Izquierda',
    'Glúteo · Derecha',
    'Glúteo · Izquierda',
    'Genital',
    'Perianal',
    'Perineal',
    'Muslo · Derecha',
    'Muslo · Izquierda',
    'Pliegue inframamario · Derecha',
    'Pliegue inframamario · Izquierda',
    'Mama · Derecha',
    'Mama · Izquierda',
    'Intermamaria',
    'Cuero cabelludo',
    'Otra localización',
]);
export const lesiones = Object.freeze([
    'Nódulos inflamatorios',
    'Abscesos',
    'Fístulas no drenantes',
    'Fístulas drenantes',
]);
export const celda = (fila, columna) => 'zona_' + fila + '_' + columna;
export const nombreZona = (i) => zonas[i];
const entero = (v) => typeof v === 'string' && /^\d+$/.test(v) && Number.isSafeInteger(Number(v)) && Number(v) >= 0;
export function analizarExploracion(datos) {
    const totales = [0, 0, 0, 0],
        filas = [],
        errores = [],
        coincidencias = [];
    let incompletas = 0,
        cantidades = 0;
    for (let i = 0; i < zonas.length; i++) {
        const valores = lesiones.map((_, j) => datos[celda(i, j)] ?? '');
        const usados = valores.filter((t) => t !== '').length;
        if (!usados) continue;
        cantidades += usados;
        if (usados < 4) incompletas++;
        valores.forEach((v, j) => {
            if (v === '') return;
            if (!entero(v) || !Number.isSafeInteger(totales[j] + Number(v))) errores.push(celda(i, j));
            else totales[j] += Number(v);
        });
        if (Number(valores[2]) > 0 && Number(valores[3]) > 0) coincidencias.push(i);
        filas.push({ i, valores });
    }
    const inactiva = datos.EX01 === 'No realizada';
    const subtotal =
        errores.length || !cantidades || inactiva
            ? null
            : calcularIHS4({ nodulos: totales[0], abscesos: totales[1], drenantes: totales[3] });
    let motivo = '';
    if (inactiva) motivo = 'Exploración no realizada';
    else if (errores.length) motivo = 'Revisa las celdas resaltadas. Usa enteros no negativos.';
    else if (!cantidades) motivo = 'Sin recuentos. Un campo vacío no equivale a cero.';
    else if (subtotal === null) motivo = 'El total no es representable.';
    else if (incompletas) motivo = 'Hay zonas con recuento parcial. Completa o confirma los ceros.';
    else if (filas.some((f) => f.i === zonas.length - 1 && !String(datos.otraZona || '').trim()))
        motivo = 'Especifica la otra localización.';
    else if (coincidencias.length && !datos.distintas)
        motivo = 'Confirma que las fístulas de ambos tipos son lesiones distintas.';
    else if (datos.EX01 !== 'Completa') motivo = 'Falta una exploración completa.';
    else if (!datos.EX05) motivo = 'Confirma la cobertura global y que no hay duplicados.';
    const total = motivo ? null : subtotal;
    return {
        totales,
        filas,
        errores,
        coincidencias,
        motivo,
        subtotal,
        total,
        grado: total === null ? '' : total <= 3 ? 'Leve' : total <= 10 ? 'Moderada' : 'Grave',
    };
}
export function comparar(actual, fecha, referencia) {
    if (
        !Number.isSafeInteger(actual) ||
        actual < 0 ||
        !referencia ||
        !Number.isSafeInteger(referencia.valor) ||
        referencia.valor < 0 ||
        !diaValido(fecha) ||
        !diaValido(referencia.fecha) ||
        fecha <= referencia.fecha
    )
        return null;
    const diferencia = actual - referencia.valor;
    return {
        diferencia,
        dias: (Date.parse(fecha) - Date.parse(referencia.fecha)) / 86400000,
        porcentaje: referencia.valor > 0 ? (-100 * diferencia) / referencia.valor : null,
        respuesta: referencia.valor > 0 ? 100n * BigInt(-diferencia) >= 55n * BigInt(referencia.valor) : null,
    };
}
export function diaValido(s) {
    return (
        typeof s === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(s) &&
        Number.isFinite(Date.parse(s)) &&
        new Date(s).toISOString().slice(0, 10) === s
    );
}
