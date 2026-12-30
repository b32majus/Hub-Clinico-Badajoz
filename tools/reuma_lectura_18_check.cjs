// REU-18 · Comparar lector rápido y lector de referencia sobre el mismo XLSX.
'use strict';
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const X = require('../vendor/sheetjs/xlsx.full.min.js'), contrato = require('../modules/reumaR17.js');
const read = f => fs.readFileSync(f, 'utf8');
const ctx = vm.createContext({ XLSX:X, HubTools:{reumaR17:contrato}, importScripts(){},
    postMessage(){}, Blob, TextDecoder, DecompressionStream });
ctx.self = ctx;
for (const name of ['reumaZip','reumaXml','reumaHoja'])
    vm.runInContext(read('modules/'+name+'.js'), ctx);
const host = read('modules/r17/sesion.html');
assert.match(host, /<meta charset="utf-8">\s*<meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; form-action 'self'">/);
assert.doesNotMatch(host, /(?:src|href)="(?:https?:)?\/\//);
assert.match(host, /<nx-shell raiz="\.\.\/\.\.\/"/);
assert.match(host, /href="\.\.\/\.\.\/css\/nexus_\w+\.css[^"]+">\s*<link rel="stylesheet" href="\.\.\/\.\.\/css\/nexus_base\.css/);
(async () => {
    const file = fs.readFileSync('data/ReumaNEXus_R17_DEMO.xlsx');
    const zip = await ctx.abrirZipR17(new Blob([file]));
    const book = X.read(file), esperado = contrato.inspeccionar(X,book);
    assert.ok(!esperado.error);
    for (const hoja of contrato.hojas) {
        const pos = book.SheetNames.indexOf(hoja)+1;
        const xml = await ctx.textoZipR17(zip['xl/worksheets/sheet'+pos+'.xml']);
        const { json, canonico } = ctx.compactarHoja(xml,hoja,false,[]);
        assert.equal(canonico, esperado.canonico[hoja]);
        const { patrones, valores, filas, nombres } = JSON.parse(json);
        assert.equal(filas.length, esperado.filas[hoja].length);
        filas.forEach(([patron,...indices],i) => {
            const row = Object.fromEntries(nombres.map(k=>[k,'']));
            patrones[patron].forEach((col,j) => { row[nombres[col]] = valores[indices[j]]; });
            assert.deepEqual(row, esperado.filas[hoja][i]);
        });
    }
    for (const cell of ['<c r="A1"><f>1+1</f><v>2</v></c>', '<c r="A1" t="e"><v>#N/A</v></c>'])
        assert.throws(()=>ctx.leerXmlR17('<worksheet><sheetData><row r="1">'+cell+'</row></sheetData></worksheet>',()=>{}));
    console.log('REU-18 OK · sesión, cinco hojas, fórmulas y errores');
})().catch(err => { console.error(err); process.exitCode = 1; });
