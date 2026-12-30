// REU-18F.2 · subconjunto estricto OOXML, sin DOM. El llamante descarta la
// hoja entera ante cualquier excepción y reinicia con el lector compatible.
globalThis.leerXmlR17 = function leerXmlR17(xml, emitir, compartidas) {
    'use strict';
    function incompatible() { throw new Error('Hoja XML fuera del perfil rápido R17'); }
    const entidades = {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"};
    function literal(v) {
        if (/[\r\u0000-\u0008\u000b\u000c\u000e-\u001f]|_x[\da-f]{4}_|]]>/i.test(v)) incompatible();
        if (!v.includes('&')) return v;
        if (/&(?!(?:amp|lt|gt|quot|apos);)/.test(v)) incompatible();
        return v.replace(/&(amp|lt|gt|quot|apos);/g, (_, nombre) => entidades[nombre]);
    }
    const inicio = xml.indexOf('<sheetData>');
    if (inicio < 0 || /<!|<(?:row|c|sheetData)\b/.test(xml.slice(0,inicio))) incompatible();
    let pos = inicio + '<sheetData>'.length;
    const fila = /\s*<row r="([1-9]\d{0,6})"(\/?)>/y;
    const celda = /\s*<c r="([A-Z]{1,3})([1-9]\d{0,6})"(?: t="(str|inlineStr|s|n|b)")?>/y;
    const cerrar = /\s*<\/row>/y;
    let anterior = 0;
    for (;;) {
        fila.lastIndex = pos;
        const cab = fila.exec(xml);
        if (!cab) break;
        pos = fila.lastIndex;
        const n = Number(cab[1]);
        if (n <= anterior || n > 1048576) incompatible();
        anterior = n;
        const valores = [];
        let previa = -1;
        if (!cab[2]) {
            for (;;) {
                celda.lastIndex = pos;
                const m = celda.exec(xml);
                if (!m) break;
                pos = celda.lastIndex;
                if (m[2] !== cab[1]) incompatible();
                const ref = m[1];
                let col = 0;
                for (let i=0; i<ref.length; i++) col = col*26 + ref.charCodeAt(i)-64;
                col--;
                if (col <= previa || col >= 16384) incompatible();
                previa = col;
                const t = m[3];
                const inline = t === 'inlineStr';
                const apertura = inline ? '<is><t>' : '<v>';
                const fin = inline ? '</t></is></c>' : '</v></c>';
                if (!xml.startsWith(apertura,pos)) incompatible();
                pos += apertura.length;
                const hasta = xml.indexOf('<',pos);
                if (hasta < 0 || !xml.startsWith(fin,hasta)) incompatible();
                const texto = xml.slice(pos,hasta);
                pos = hasta + fin.length;
                if (inline || t === 'str') valores[col] = literal(texto);
                else if (t === 's') {
                    if (!/^(0|[1-9]\d*)$/.test(texto) || !Array.isArray(compartidas)
                        || typeof compartidas[texto] !== 'string') incompatible();
                    valores[col] = compartidas[texto];
                } else if (t === 'b') {
                    if (texto !== '0' && texto !== '1') incompatible();
                    valores[col] = texto === '1';
                } else {
                    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(texto)
                        || !Number.isFinite(Number(texto))) incompatible();
                    valores[col] = Number(texto);
                }
            }
            cerrar.lastIndex = pos;
            if (!cerrar.test(xml)) incompatible();
            pos = cerrar.lastIndex;
        }
        emitir(n,valores);
    }
    const resto = xml.slice(pos);
    if (!anterior || !/^\s*<\/sheetData>/.test(resto) ||
        /<!|<(?:row|c|sheetData|mergeCells|f)\b|<\/sheetData>[\s\S]*<\/sheetData>/.test(resto)
        || !/<\/worksheet>\s*$/.test(resto)) incompatible();
};
