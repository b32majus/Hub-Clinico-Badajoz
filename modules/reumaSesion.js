// R17. En la pestaña guardamos solo las columnas presentes, agrupadas por
// patrón de visita. Los índices remiten a valores tipados, nunca a texto inferido.
function serializarR17(db, contrato) {
    const copia = { ...db, formatoSesion: 'r17-1' };
    for (const hoja of contrato.hojas) {
        const nombres = [], columnas = new Map();
        const patrones = [], valores = [], tipos = new Map(), indices = new Map();
        const filas = db[hoja].map(fila => {
            const campos = Object.keys(fila).filter(k => fila[k] !== '');
            const posiciones = campos.map(k => {
                if (!columnas.has(k)) columnas.set(k, nombres.push(k) - 1);
                return columnas.get(k);
            });
            const clave = posiciones.join(',');
            if (!tipos.has(clave)) tipos.set(clave, patrones.push(posiciones) - 1);
            const datos = [tipos.get(clave)];
            for (const campo of campos) {
                const v = fila[campo];
                if (!indices.has(v)) indices.set(v, valores.push(v) - 1);
                datos.push(indices.get(v));
            }
            return datos;
        });
        copia[hoja] = { nombres, patrones, valores, filas };
    }
    return JSON.stringify(copia);
}

function profesionalesR17(sheetData) {
    return sheetData.map(row => {
        // ============================================================
        // Normalizar columna de CARGO
        // ============================================================
        const cargoKey = Object.keys(row).find(key => key.toLowerCase() === 'cargo' || key.toLowerCase() === 'rol');
        if (cargoKey && row[cargoKey] !== undefined && !row.cargo) {
            row.cargo = row[cargoKey];
            if (cargoKey !== 'cargo') { // Only delete if it's not already 'cargo'
                delete row[cargoKey];
            }
        }

        // ============================================================
        // Normalizar columna de NOMBRE
        // ============================================================
        const nombreKey = Object.keys(row).find(key => {
            const keyLower = key.toLowerCase();
            return keyLower.includes('nombre') ||
                keyLower === 'name' ||
                keyLower === 'profesional';
        });

        if (nombreKey && row[nombreKey] !== undefined && !row.Nombre_Completo) {
            row.Nombre_Completo = row[nombreKey];
            // Eliminar la clave original solo si es diferente
            if (nombreKey !== 'Nombre_Completo') {
                delete row[nombreKey];
            }
        }

        return row;
    });
}
