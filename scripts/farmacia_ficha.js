// Solo consulta. Nunca leer identificadores de pacientes ni escribir en el acto.
const id = key => document.getElementById(key);
const dialog = id('fhFicha');
const envase = id('fhValidadoEnvase');
const official = 'https://www.sanidad.gob.es/farmacia/medicamentos.do';
const cima = 'https://cima.aemps.es/cima/';
let active;
let loaded;
let loadedAt = 0;

function node(tag, value) {
    const n = document.createElement(tag);
    if (value !== undefined) n.textContent = value;
    return n;
}

function fields(entries) {
    const list = node('dl');
    for (const [label, value, full] of entries) {
        const pair = node('div');
        if (full) pair.className = 'ff-full';
        pair.append(node('dt', label), node('dd', value));
        list.append(pair);
    }
    return list;
}

async function identification(reg, cn, signal) {
    const target = id('ffIdent');
    target.textContent = 'Consultando CIMA…';
    try {
        const res = await fetch(cima + 'rest/medicamento?nregistro=' + encodeURIComponent(reg),
            {signal: AbortSignal.any([signal,AbortSignal.timeout(12000)]), credentials:'omit', referrerPolicy:'no-referrer'});
        if (!res.ok) throw Error();
        const drug = await res.json();
        if (signal.aborted) return;
        if (String(drug.nregistro) !== reg || !drug.nombre) throw Error();
        const pack = cn && drug.presentaciones?.find(p => String(p.cn) === cn);
        target.replaceChildren(fields([['Principio activo', drug.pactivos], ['Registro', reg],
            ['Código nacional', cn || 'Sin seleccionar'], ['Medicamento', drug.nombre, true]]));
        if (cn && !pack) target.append(node('p','NEXus · CIMA no ha confirmado este envase en la consulta actual.'));
        const links = node('div');
        links.className = 'ff-links';
        for (const [type,label] of [[1,'Ficha técnica'],[2,'Prospecto']]) {
            const url = drug.docs?.find(doc => doc.tipo === type)?.url;
            if (!url || !url.startsWith(cima)) continue;
            const a = node('a', label + ' ↗');
            Object.assign(a,{href:url, target:'_blank', rel:'noopener noreferrer'});
            links.append(a);
        }
        if (links.childElementCount) target.append(links);
    } catch {
        if (!signal.aborted) target.textContent = 'NEXus · No se ha podido actualizar CIMA. Se conserva la selección del formulario.';
    }
}

async function download() {
    const res = await fetch('data/catalogos/farmacia/bifimed/catalogo.json.gz', {cache:'no-store',signal:AbortSignal.timeout(25000)});
    if (!res.ok) throw Error();
    const raw = await res.blob();
    const sig = new Uint8Array(await raw.slice(0,2).arrayBuffer());
    const stream = sig[0] === 31 && sig[1] === 139
        ? raw.stream().pipeThrough(new DecompressionStream('gzip')) : raw.stream();
    const data = await new Response(stream).json();
    if (data.schema_version !== 1 || data.fuente !== official || !data.fecha_descarga_utc ||
        !Number.isFinite(Date.parse(data.fecha_descarga_utc)) ||
        data.columnas_medicamentos.length !== 30 || data.columnas_indicaciones.length !== 5 ||
        !data.total_cn || Object.keys(data.por_cn).length !== data.total_cn) throw Error();
    return data;
}

function original(data, cn) {
    const entry = data.por_cn[cn];
    const headings = data.columnas_medicamentos;
    const columns = data.columnas_indicaciones;
    const content = document.createDocumentFragment();
    if (!entry) return null;
    const row = entry.medicamento;
    const indications = entry.indicaciones_centralizadas;
    const matches = (r, size) => Array.isArray(r) && r[0] === cn && r.length === size &&
        r.every(v => typeof v === 'string');
    if (!matches(row, headings.length) || !Array.isArray(indications) ||
        !indications.every(r => matches(r, columns.length))) throw Error();
    // Columna y texto originales, incluidos vacíos. El orden de expedientes es el del XLS.
    const main = [10,7,12,11,8,9,13];
    const pairs = indices => fields(indices.map(i => [headings[i], row[i], [2,11].includes(i) || ([8,9].includes(i) && row[i] !== "")]));
    content.append(pairs(main));
    if (indications.length) {
        const table = node('table');
        const head = table.createTHead().insertRow();
        // El CN, común a todas las filas, ya figura en la cabecera de la ficha.
        for (const label of columns.slice(1)) {
            const th = node('th',label);
            th.scope = 'col';
            head.append(th);
        }
        const body = table.createTBody();
        for (const line of indications) {
            const tr = body.insertRow();
            for (const value of line.slice(1)) tr.append(node('td', value));
        }
        content.append(table);
    }
    const more = node('details');
    more.append(node('summary','Otros campos de MEDICAMENTOS'),
        pairs(headings.map((_, i) => i).filter(i => !main.includes(i))));
    content.append(more);
    return content;
}

async function financing(cn, signal) {
    const status = id('ffEstado');
    status.textContent = 'NEXus · Consultando la copia de BIFIMED…';
    try {
        if (Date.now() - loadedAt > 300000) { loaded = null; loadedAt = Date.now(); }
        loaded ??= download().catch(error => { loaded = null; throw error; });
        const data = await loaded;
        if (signal.aborted) return;
        const result = original(data, cn);
        const date = new Date(data.fecha_descarga_utc);
        id('ffFuente').textContent = 'Ministerio de Sanidad · CN ' + cn + ' · Descarga ' +
            date.toLocaleString('es-ES',{timeZone:'Europe/Madrid'}) + ' (Madrid) · ' +
            (data.edicion_fuente || 'Edición no indicada') + ' · Consulta ' + new Date().toLocaleDateString('es-ES');
        const notices = [];
        if (Date.now() - date.getTime() > 7 * 86400000) notices.push('La copia tiene más de siete días. Comprueba su vigencia en BIFIMED.');
        if (!result) notices.push('Este CN no figura en la copia consultada. Comprueba la ficha oficial.');
        else {
            id('ffOriginal').replaceChildren(result);
            if (!data.por_cn[cn].indicaciones_centralizadas.length)
                notices.push('Sin filas para este CN en la hoja INDICACIONES CENTRALIZADOS.');
        }
        status.textContent = notices.length ? 'NEXus · ' + notices.join(' ') : '';
    } catch {
        if (!signal.aborted) status.textContent = 'NEXus · Copia no disponible. Consulta BIFIMED en el enlace oficial.';
    }
}

function openSheet() {
    active?.abort();
    active = new AbortController();
    const reg = envase.dataset.registroCima || '';
    const option = envase.selectedOptions[0];
    const cn = reg && !envase.disabled && option && !option.disabled && /^[0-9]{6}$/.test(option.value) ? option.value : '';
    id('fhFichaNombre').textContent = cn ? option.title : id('fhValidadoFarmaco').value || 'Consulta del medicamento';
    id('ffBifiLink').href = cn ? official + '?cn=' + cn + '&metodo=verDetalle' : official;
    id('ffCimaLink').href = reg ? cima + 'publico/detalle.html?nregistro=' + encodeURIComponent(reg) : cima + 'publico/home.html';
    id('ffFuente').replaceChildren();
    id('ffOriginal').replaceChildren();
    id('ffIdent').textContent = 'NEXus · Selecciona un medicamento de CIMA en el formulario.';
    id('ffEstado').textContent = 'NEXus · Selecciona un envase con código nacional para consultar BIFIMED.';
    dialog.showModal();
    dialog.querySelector('.ff-scroll').scrollTop = 0;
    if (reg) identification(reg, cn, active.signal);
    if (cn) financing(cn, active.signal);
}
id('fhVerFicha').addEventListener('click', openSheet);
dialog.addEventListener('close', () => active?.abort());
