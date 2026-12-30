// Ejecutar desde la raíz con node tools/reuma_r17_check.cjs
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const X=require('../vendor/sheetjs/xlsx.full.min.js');
const R=require('../modules/reumaR17.js');
// SHA-256 de los nombres unidos por tabuladores, extraídos del XLSX privado validado.
const huellas={
    "AR": "b6e45a155c6197b205c8db2204a215e32d43bf71d4b1fbb46523fd65e986cde4",
    "APS": "70854968782295331c23822b8af5f2fe3a735d323a0d84284882bc9341aab27a",
    "ESPA": "1c7a1ec40e830d6e0cdfbc317756018831b2c69f8fd6c607f2a20268b14e1d67",
    "LES": "48e9fd6be52cbac39759ca8fdc3e775f72b1513630ae4877309c77b236bf8f61",
    "SJOGREN": "d7b82c8a5ce0b2dfd9d91ad9effbebeaca9d8f2ea36566321b828fcfa381fa90"
};
// ART-03 conserva las 724 columnas originales intactas. Sólo APs crece.
assert.equal(crypto.createHash('sha256').update(R.cabeceras.APS.slice(0,724).join('\t')).digest('hex'),'38f8924016e9a1cb1f4b6b8d33c5a1ffc1fef25b2a2c6eb150dee90f7dded21b');
assert.equal(R.cabeceras.APS.length,802);
for (const [prefijo,total] of [['NAD_',68],['NAT_',66]]) {
    assert.equal(R.cabeceras.APS.filter(k=>k.startsWith(prefijo)&&k!==prefijo+'Total').length,total);
}
assert(!R.cabeceras.APS.some(k=>k.startsWith('NAT_cadera')));
const libro=R.crearLibro(X);
const plantilla=R.inspeccionar(X,libro);
assert(!plantilla.error,plantilla.error);
assert.equal(R.cabeceras.AR.filter(x=>R.hojas.every(h=>R.cabeceras[h].includes(x))).length,583);
const serializar=b=>X.write(b,{type:'buffer',bookType:'xlsx'});
const abrir=b=>X.read(serializar(b));
for(const h of R.hojas){
    const nombres=R.cabeceras[h];
    assert.equal(crypto.createHash('sha256').update(nombres.join('\t')).digest('hex'),huellas[h],h);
    for(const [i,tipo] of ['Primera Visita','Seguimiento'].entries()){
        const valores={ID_Paciente:'0007',Acto_ID:h+i,Acto_Anterior_ID:i?h+'0':'',
            Diagnostico_Primario:h.toLowerCase(),Tipo_Visita:tipo,Fecha_Visita:'2026-12-30',
            EVA_Global:0,EVA_Dolor:'',Previo_9_Motivo:'Prueba sintética',
            Med_18_Episodio_ID:'E18',Med_18_Fecha_Efectiva:'2027-01-03'};
        if(i) valores[nombres.at(-1)]=h==='APS'?'SI':h==='SJOGREN'?'Prueba':'2027-01-10';
        const celdas=R.paraPegado(plantilla,h,valores).split('\t');
        assert.equal(celdas.length,nombres.length);
        X.utils.sheet_add_aoa(libro.Sheets[h],[celdas],{origin:'A'+(i+2)});
    }
}
const copia=abrir(libro);
const datos=R.inspeccionar(X,copia);
assert(!datos.error,datos.error);
for(const h of R.hojas){
    const [primera,seg]=datos.filas[h];
    assert.equal(datos.filas[h].length,2);
    assert.equal(primera.ID_Paciente,'0007');
    assert.equal(primera.EVA_Global,'0');
    assert.equal(primera.EVA_Dolor,'');
    assert.equal(primera.Previo_9_Motivo,'Prueba sintética');
    assert.equal(primera.Med_18_Fecha_Efectiva,'2027-01-03');
    assert.equal(seg.Acto_Anterior_ID,primera.Acto_ID);
    assert.equal(seg[R.cabeceras[h].at(-1)],h==='APS'?'SI':h==='SJOGREN'?'Prueba':'2027-01-10');
    assert.equal(primera[R.cabeceras[h].at(-1)],'');
}
const ar=copia.Sheets.AR;
for(const n of [1,2,3]) [ar['A'+n],ar['B'+n]]=[ar['B'+n],ar['A'+n]];
ar.E2={t:'n',v:45292};
const otro=R.inspeccionar(X,copia);
assert.equal(otro.filas.AR[0].ID_Paciente,'0007');
assert.equal(otro.filas.AR[0].Fecha_Visita,'2024-01-01');
assert.throws(()=>R.paraPegado(otro,'AR',otro.filas.AR[0]),/orden/);
ar.B2.f='1+1';
assert.match(R.inspeccionar(X,copia).error,/Fórmula/);
delete ar.B2.f;
ar.B1=ar.A1;
assert.match(R.inspeccionar(X,copia).error,/duplicada/);
delete copia.Sheets.AR;
assert.match(R.inspeccionar(X,copia).error,/Falta/);
for (const dato of [{Cuerpo:'x'},{Nombre_Paciente:'=1+1'},{Nombre_Paciente:'A\tB'},{ID_Paciente:7}])
    assert.throws(()=>R.exportar('AR',{ID_Paciente:'0007',...dato}));
console.log('PASS R17 · 5 huellas, 583 comunes, 10 actos, reordenación, fecha serial y rechazos');
