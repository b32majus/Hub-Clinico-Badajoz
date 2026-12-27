import perfil from '../modules/reuma_visit_profile.js';

// Mantener cada valor del escenario sintético en el encabezado real de escritura.
export function prepararLibroV2(X, libro) {
    for (const hoja of perfil.hojas) {
        const filas = X.utils.sheet_to_json(libro.Sheets[hoja]);
        const datos = filas.map(fila => {
            if ('Diagnostico_Principal' in fila && !('Diagnostico_Primario' in fila)) {
                fila.Diagnostico_Primario = fila.Diagnostico_Principal;
                delete fila.Diagnostico_Principal;
            }
            for (const nombre of Object.keys(fila)) {
                if (!perfil.cabeceras.includes(nombre)) throw Error('Columna de prueba sin destino: ' + nombre);
            }
            return perfil.cabeceras.map(k => fila[k] ?? '');
        });
        libro.Sheets[hoja] = X.utils.aoa_to_sheet([[...perfil.cabeceras], ...datos]);
    }
}
