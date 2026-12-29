(function () {
    'use strict';

    const mgDl = ['mg/dL', /^mg\s*\/\s*dl$/];
    const mgL = ['mg/L', /^mg\s*\/\s*l$/];
    const recuento = ['/µL', /^(?:c[eé]l(?:ulas)?\s*)?\/\s*[µμu]l$/];
    const medidas = [
        ['PCR', /^(?:pcr|proteina c reactiva)\b/, [mgL, mgDl]],
        ['VSG', /^(?:vsg|velocidad de sedimentacion(?: globular)?)\b/, [['mm/h', /^mm\s*\/\s*h$/]]],
        ['Hemoglobina', /^(?:hemoglobina|hgb|hb)\b/, [['g/dL', /^g\s*\/\s*dl$/]]],
        ['Leucocitos', /^(?:leucocitos|wbc)\b/, [recuento]],
        ['Plaquetas', /^(?:plaquetas|plt)\b/, [recuento]],
        ['Colesterol_Total', /^colesterol\s+total\b/, [mgDl]],
        ['Trigliceridos', /^trigliceridos\b/, [mgDl]],
        ['Creatinina', /^creatinina(?:\s+(?:serica|en suero|plasmatica|en plasma))?\b/, [mgDl]],
        ['Filtrado', /^(?:filtrado glomerular estimado|filtrado estimado|tfge|egfr)\b/, [
            ['mL/min/1,73 m²', /^ml\s*\/\s*min\s*\/\s*1[,.]73\s*m(?:²|\^?2)$/]
        ]],
        ['Proteinas_24h', /^(?:proteinas?|proteinuria)(?:\s+en\s+orina)?(?:\s+(?:de|en))?\s+24\s*(?:horas?|h)\b/, [
            ['mg/24 h', /^mg\s*\/\s*24\s*(?:h|horas?)$/]
        ], 'orina'],
        ['Cociente_PC', /^(?:(?:cociente|relacion|ratio)\s+)?proteinas?\s*\/\s*creatinina\b/, [
            ['mg/g', /^mg\s*\/\s*g$/], ['mg/mmol', /^mg\s*\/\s*mmol$/], ['g/g', /^g\s*\/\s*g$/]
        ], 'orina'],
        ['Neutrófilos', /^neutrofilos\b/, []],
        ['AST', /^(?:ast|got|aspartato aminotransferasa)\b/, []],
        ['ALT', /^(?:alt|gpt|alanina aminotransferasa)\b/, []],
        ['GGT', /^(?:ggt|gamma[- ]?gt|gamma[- ]glutamil ?transferasa)\b/, []],
        ['Fosfatasa alcalina', /^fosfatasa alcalina\b/, []]
    ];
    const tipoMuestra = /^(?:muestra\s*(?:de|:)?\s*)?(sangre|suero|plasma|orina|hematologia|hemograma)(?=\s|[:–—-]|$)/;
    const recogida = /^(?:(?:fecha\s+(?:de\s+)?muestra)|(?:(?:fecha\s+(?:de\s+)?)?(?:recogida|extraccion|toma(?:\s+de\s+muestra)?|obtencion)))(?=\s|[:–—-]|$)/;
    const fechaCompleta = /\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{4})\b/g;
    const numero = /^([<>≤≥]=?)?\s*([-−]?\d+(?:[.,]\d+)?)(?=$|[\s%a-zµμ/])/i;
    const referenciaExplicita = /(?:\s+[.(\[]*|\s*[([]\s*)(?:(?:intervalo|rango|valores?)\s+de\s+referencia|referencia)\b/;

    function normalizar(texto) {
        return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    }

    function fechaISO(texto) {
        const fechas = [...texto.matchAll(fechaCompleta)];
        if (fechas.length !== 1) return '';
        const partes = fechas[0][0].split(/[/-]/);
        const ordenadas = partes[0].length === 4 ? partes : partes.reverse();
        const iso = ordenadas.map(parte => parte.padStart(2, '0')).join('-');
        const fecha = new Date(iso);
        return Number.isFinite(fecha.getTime()) && fecha.toISOString().slice(0, 10) === iso ? iso : '';
    }

    function unidadDe(texto, unidades) {
        return unidades.find(([, variante]) => variante.test(texto))?.[0] || '';
    }

    function resultado(linea, texto, [key, etiqueta, unidades, muestraEsperada = 'sangre'], contexto, esLES) {
        const sample = contexto.sample || muestraEsperada;
        const candidato = {
            key,
            value: '',
            unit: '',
            date: contexto.date,
            source: linea,
            reason: '',
            sample,
            sampleId: sample + '-' + contexto.bloque,
            comparator: ''
        };
        const inicio = texto.match(etiqueta)[0].length;
        const datos = linea.normalize('NFC').slice(inicio).replace(/^[\s:=|]+/, '');
        const separador = normalizar(datos).search(referenciaExplicita);
        const literal = (separador < 0 ? datos : datos.slice(0, separador)).trim();
        const datoNormalizado = normalizar(literal);
        const partes = datoNormalizado.match(numero);
        if (partes) {
            candidato.comparator = partes[1] || '';
            candidato.value = partes[2].replace('−', '-').replace(',', '.');
            if (Number(candidato.value) === 0) candidato.value = '0';
            const unidadEscrita = literal.slice(partes[0].length).trim().replace(/\.$/, '');
            candidato.unit = unidadDe(normalizar(unidadEscrita), unidades) || unidadEscrita;
        }

        if (!unidades.length) candidato.reason = 'Sin campo de destino definido';
        else if (muestraEsperada === 'orina' && !esLES) candidato.reason = 'Cuantificación disponible solo en LES';
        else if (sample !== muestraEsperada) candidato.reason = 'El tipo de muestra no corresponde al parámetro';
        else if (contexto.fechaDudosa) candidato.reason = 'Fecha de recogida inválida o ambigua';
        else if (/^(?:prueba\s+)?no realizad[ao]\b/.test(datoNormalizado)) candidato.reason = 'Prueba no realizada';
        else if (/^(?:resultado\s+)?pendiente\b/.test(datoNormalizado)) candidato.reason = 'Prueba pendiente';
        else if (!partes) candidato.reason = 'Resultado ausente, cualitativo o no interpretable';
        else if (candidato.comparator) candidato.reason = 'Resultado con comparador. Revisar el límite informado';
        else if (!unidadDe(normalizar(candidato.unit), unidades)) {
            candidato.reason = candidato.unit ? 'Unidad, intervalo o texto adicional por revisar' : 'Falta la unidad';
        } else if (Number(candidato.value) < 0 || !Number.isFinite(Number(candidato.value))) {
            candidato.reason = 'Cifra no compatible con el campo';
        } else if (unidades.includes(recuento) && !/^\d+$/.test(candidato.value)) {
            candidato.reason = 'Recuento con separador decimal o de millares por revisar';
        }
        return candidato;
    }

    function parse(texto, esLES) {
        const candidatos = [];
        const porMuestra = new Map();
        let contexto = { sample: '', date: '', bloque: 0, fechaDudosa: false };
        for (const fragmento of String(texto ?? '').split(/[\r\n;]+/)) {
            const linea = fragmento.trim();
            const comparable = normalizar(linea);
            const cabecera = comparable.match(tipoMuestra);
            const esRecogida = recogida.test(comparable);
            if (cabecera || esRecogida) {
                const tipo = cabecera?.[1] || comparable.match(/\b(sangre|suero|plasma|orina)\b/)?.[1];
                const date = fechaISO(comparable);
                const sample = tipo === 'orina' ? 'orina' : tipo ? 'sangre' : contexto.sample;
                const menciónDeFecha = /\b\d{1,4}[/-]\d/.test(comparable);
                contexto = { sample, date, bloque: contexto.bloque + 1, fechaDudosa: !date && menciónDeFecha };
                continue;
            }

            const medida = medidas.find(([, etiqueta]) => etiqueta.test(comparable));
            if (!medida) continue;
            const candidato = resultado(linea, comparable, medida, contexto, Boolean(esLES));
            const id = candidato.sampleId + ':' + candidato.key;
            const anterior = porMuestra.get(id);
            if (anterior) {
                if (!anterior.reason) anterior.reason = 'Varios resultados para el mismo parámetro y muestra';
                if (!candidato.reason) candidato.reason = 'Varios resultados para el mismo parámetro y muestra';
            } else {
                porMuestra.set(id, candidato);
            }
            candidatos.push(candidato);
        }
        return candidatos;
    }

    window.ReumaLector = Object.freeze({ parse });
})();
