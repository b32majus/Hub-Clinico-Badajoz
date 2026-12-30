// T2 · Una historia sintética por hoja, ida y vuelta por el módulo T1.
const assert=require('node:assert/strict');
const X=require('../vendor/sheetjs/xlsx.full.min.js');
const R=require(process.argv[2] ? require('node:path').resolve(process.argv[2]) : '../modules/reumaR17.js');
globalThis.HubTools={reumaR17:R};
const M=require('../modules/r17/motor2a.js');
require('../modules/r17/adaptador2c.js');
const A=globalThis.R17Adaptador, w=R.crearLibro(X);
const dia=n=>'2026-03-'+String(n).padStart(2,'0');
const l={familia:'FAMEs',farmaco:'Demo',dosis:'10',episodioId:'A'};
const p={...l,episodioId:'B',decision:'Prescribir',efectiva:dia(15)};
for(const hoja of R.hojas){
    const acto=(id,anteriorId,d,lineas)=>({id,anteriorId,fecha:dia(d),hoja,cip:'001',lineas,extras:{EVA_Global:0}});
    const a=acto('1','',1,[{...l,decision:'Ajustar',dosis:'20',efectiva:dia(10)},{...l,decision:'Entrada'},{...p}]);
    a.previos=Array.from({length:9},(_,i)=>({familia:'FAMEs',farmaco:'Prueba '+i,motivo:'Demo'}));
    if(hoja==='SJOGREN')a.lineas[2].finalidad='Otra';
    const b=acto('2','1',1,[{...l,decision:'Discontinuar',efectiva:dia(15)}]);
    const c=acto('3','2',5,[{...p,decision:'CancelarInicio',efectiva:''}]);
    const d=acto('4','3',20,[{...l,episodioId:'C',decision:'Prescribir',cantidad:'7',unidad:'DIAS',fin:dia(26)}]);
    const rows=[c,b,d,a].map(v=>R.exportar(hoja,A.aFila(v)).split('\t'));
    X.utils.sheet_add_aoa(w.Sheets[hoja],rows,{origin:'A2'});
    assert.throws(()=>A.aFila({...a,lineas:Array(19).fill(l)}));
    assert.throws(()=>A.aFila({...a,previos:[...a.previos,a.previos[0]]}));
}
const vista=R.inspeccionar(X,X.read(X.write(w,{bookType:'xlsx',type:'array'})));
assert(!vista.error,vista.error);
for(const h of R.hojas) {
    const actos=M.ordenar(vista.filas[h].map(f=>A.deFila(h,f)));
    const corte=(diaNum,id)=>M.resolver(actos,dia(diaNum),id);
    assert.equal(actos[0].previos[8].farmaco,'Prueba 8');
    assert.equal(actos[0].extras.EVA_Global,'0');
    if(h==='SJOGREN')assert.equal(actos[0].lineas[2].finalidad,'Otra');
    assert.equal(corte(1,'1').programados.length,2);
    assert.equal(corte(1,'2').programados.length,3);
    assert.equal(corte(9).vigentes[0].dosis,'10');
    assert.equal(corte(10).vigentes[0].dosis,'20');
    assert.equal(corte(15).vigentes.length,0);
    assert.equal(corte(15).cerrados.find(v=>v.episodioId==='B').estado,'Cancelado');
    assert.equal(corte(26).vigentes[0].episodioId,'C');
    assert.equal(corte(27).vigentes.length,0);
    assert.throws(()=>M.ordenar(actos.slice(1)));
}
console.log('PASS T2 · 5 hojas, 20 actos XLSX, H1–H4, mismo día, límites, reinicio y vencimiento');
