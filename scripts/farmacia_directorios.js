// farmacia_common ya ha completado el directorio desde la lista de profesionales de la sesión.
const tabla = document.querySelector('.fh-directorio .nx-tabla');
const total = document.getElementById('fhTotalDirectorio');
if (tabla && total) {
    const n = tabla.tBodies[0].rows.length;
    const personas = Boolean(document.getElementById('tbodyProfesionales'));
    const unidad = personas ? (n === 1 ? 'profesional' : 'profesionales') : (n === 1 ? 'entrada' : 'entradas');
    total.textContent = n + ' ' + unidad + ' · Solo consulta';
    if (!n) {
        const celda = tabla.tBodies[0].insertRow().insertCell();
        celda.colSpan = tabla.tHead.rows[0].cells.length;
        celda.className = 'nx-tabla__vacio';
        celda.textContent = personas ? 'No hay profesionales en el directorio.' : 'No hay fármacos en la lista.';
    }
}
