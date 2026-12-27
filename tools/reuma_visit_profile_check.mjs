#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import perfil from '../modules/reuma_visit_profile.js';
import { campos, conciliar, pcrMgL, cambiarMetodo, seleccionar } from './reuma_observaciones_ensayo.mjs';
const X = createRequire(import.meta.url)('../vendor/sheetjs/xlsx.full.min.js');
const { version, inspeccionar, campos: dic, bloqueo, leer, escribir, cabeceras } = perfil;
function guardarAbrir(w) { return X.read(X.write(w,{type:'buffer', bookType:'xlsx'})); }
function roundtrip(filas) {
    const w = X.utils.book_new();
    X.utils.book_append_sheet(w,X.utils.aoa_to_sheet(filas),'Prueba');
    return X.utils.sheet_to_json(guardarAbrir(w).Sheets.Prueba,{header:1,defval:''});
}
const wb = X.utils.book_new();
for(const hoja of perfil.hojas) X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet([[...cabeceras]]),hoja);
const bien = inspeccionar(X,wb);
assert.equal(bien.version,version);
for (const sufijo of ['','_Candelaria']) {
    const real = X.read(fs.readFileSync(new URL('../data/Hub_Clinico_Maestro_V2_DEMO'+sufijo+'.xlsx',import.meta.url)));
    assert.equal(inspeccionar(X,real).version,version);
}
for (const c of [...dic,...campos]) {
    assert.ok(c.clave && c.tipo && c.ausencia.length && 'unidad' in c && c.visita && c.destino);
}
assert.equal(dic.length,646);
assert.equal(dic.filter(c=>c.clave.startsWith('tratamiento.')).length,141);
assert.equal(dic[579].destino,'Codigo_CIE10');
// R05, tabla independiente de la expresión que construye las claves.
// Cada posición enumera fármaco, dosis, vía, pauta, otra pauta e inducción si existe.
const posiciones = {
    'llegada.sistemico': [[245,246,620,621,622],[247,248,623,624,625],[249,250,626,627,628]],
    'llegada.fame': [[251,252,629,630,631],[253,254,632,633,634],[255,256,635,636,637]],
    'llegada.biologico': [[257,258,638,639,640],[259,260,641,642,643],[261,262,644,645,646]],
    'plan.sistemico': [[213,214,595,498,499],[221,222,596,500,501],[223,224,597,502,503]],
    'plan.fame': [[215,216,598,504,505],[225,226,599,506,507],[227,228,600,508,509]],
    'plan.biologico': [[217,218,601,510,511,613],[229,230,602,512,513,614],[231,232,603,514,515,615]],
    'cambio.sistemico': [[206,207,604,516,517],[233,234,605,518,519],[235,236,606,520,521]],
    'cambio.fame': [[208,209,607,522,523],[237,238,608,524,525],[239,240,609,526,527]],
    'cambio.biologico': [[210,211,610,528,529,616],[241,242,611,530,531,617],[243,244,612,532,533,618]]
};
const atributos = ['farmaco','dosis','via','pauta','pauta_otro','induccion'];
for(const [grupo, posicionesGrupo] of Object.entries(posiciones)) {
    posicionesGrupo.forEach((cols, j) => cols.forEach((n, k) => {
        assert.equal(dic[n-1].clave, ['tratamiento',grupo,j+1,atributos[k]].join('.'));
    }));
}

const fila = cabeceras.map((k,i)=>'sintetico-'+i);
const tsv = fila.join('\t');
const original = wb.Sheets.AR;
for(const n of [497,533,579,618,619,645]) {
    wb.Sheets.AR = X.utils.aoa_to_sheet([cabeceras.slice(0,n)]);
    const parcial = inspeccionar(X,wb);
    assert.equal(parcial.version,'consulta');
    assert.ok(bloqueo(parcial,'LES',{},tsv));
}
for(const alterada of [[...cabeceras].reverse(),[...cabeceras,'Otra'],['',...cabeceras.slice(1)],
    [cabeceras[1],...cabeceras.slice(1)],['Otra'],['ID_Paciente',...cabeceras.slice(2)]]) {
    wb.Sheets.AR=X.utils.aoa_to_sheet([alterada]);
    assert.ok(inspeccionar(X,wb).error);
}
wb.Sheets.AR=original;
wb.Custprops={ ReumaPerfil:'futura' };
assert.ok(inspeccionar(X,guardarAbrir(wb)).error);
assert.ok(bloqueo(null,'LES',{},tsv));
assert.ok(bloqueo(bien,'OTRA',{},tsv));
assert.ok(bloqueo(bien,'AR',{},tsv+'\n'));
assert.ok(bloqueo(bien,'AR',{muestras:[{}]},tsv));
assert.throws(()=>escribir({'sangre.fecha':'2026-12-11'}));
assert.throws(()=>leer(fila.slice(1)));
for (const rol of ['previo','plan','cambio']) {
    for(const grupo of ['Sistemicos','Fames','Biologicos']) {
        for(const n of [0,1,3,4]) {
            assert.equal(!!bloqueo(bien,'AR',{[rol+grupo+'Entries']:Array(n).fill({farmaco:'Demo'})},tsv),n>3);
        }
    }
}
const a = leer(fila), b = leer(fila);
Object.assign(a,{nad_hombro_derecho:1,nad_hombro_izquierdo:0,basfi_p1:1,basfi_p2:0,pcr:'',vsg:'ND',fr:'NA'});
Object.assign(b,{nad_hombro_derecho:0,nad_hombro_izquierdo:1,basfi_p1:0,basfi_p2:1,pcr:0,vsg:'',fr:'ND'});
const [ra,rb]=roundtrip([escribir(a),escribir(b)]).map(leer);
assert.deepEqual(ra,a);
assert.deepEqual(rb,b);
console.log('PASS perfiles, dos plantillas, 646 posiciones, 141 atributos terapéuticos, QA14 e incompatibilidades');
const muestra = {paciente:'S1',acto:'A1',muestra:'M1',id:'R1',fecha:'2026-12-01',
    analito:'sangre.pcr',estado:'disponible',original:'2,4',unidad:'mg/dL',comparador:'='};
const casos=[muestra,{...muestra,acto:'A2'},
    {...muestra,muestra:'M2',id:'R2',original:'18',unidad:'mg/L'},
    {...muestra,muestra:'M3',id:'R3',fecha:'2026-12-03',analito:'orina.proteinas_24h',original:'32',unidad:'mg/24 h'}];
const keys=Object.keys(muestra);
const [cols,...valores]=roundtrip([keys,...casos.map(c=>keys.map(k=>c[k]))]);
const recuperados=valores.map(v=>Object.fromEntries(cols.map((k,i)=>[k,v[i]])));
assert.deepEqual(recuperados,casos);
const {resultados}=conciliar(recuperados);
assert.equal(resultados.length,3);
assert.equal(resultados[0].actos.size,2);
assert.deepEqual(resultados.map(r=>pcrMgL(r.datos)),[24,18,null]);
assert.equal(conciliar([muestra,{...muestra,paciente:'S2'}]).resultados.length,2);
const conflicto=conciliar([muestra,{...muestra,original:'4'}]);
assert.equal(conflicto.conflictos.length,1);
assert.equal(conflicto.resultados.length,0);
for (const cambio of [{unidad:''},{comparador:'<',original:'5'},{original:'<5'},{original:''},{estado:'pendiente'}])
    assert.equal(pcrMgL({...muestra,...cambio}),null);
let orina=cambiarMetodo({metodo:'24h',proteinas_24h:100,unidad:'mg/24 h'},'cociente');
assert.deepEqual(orina,{metodo:'cociente'});
orina=cambiarMetodo({...orina,proteinas_creatinina:1,unidad:'mg/g'},'24h');
assert.deepEqual(orina,{metodo:'24h'});
assert.deepEqual(seleccionar(['hematuria'],'sin_hallazgos'),['sin_hallazgos']);
assert.deepEqual(seleccionar(['no_realizado'],'cilindros'),['cilindros']);
console.log('PASS QA11–13 en ensayo aislado con XLSX. No activa nuevas capturas.');

// Perfil de revisión. La cabecera por sí sola no acredita una decisión.
const plantilla = X.read(fs.readFileSync(new URL('../data/ReumaNEXus_REU07_REVISION.xlsx',import.meta.url)));
const perfil07 = inspeccionar(X, plantilla);
assert.equal(perfil07.version,perfil.revision);
assert.equal(perfil.columnaSituacion.columna,647);
for (const hoja of perfil.hojas) {
    const ws = plantilla.Sheets[hoja];
    const cab = X.utils.sheet_to_json(ws, {header:1})[0];
    assert.deepEqual(cab,[...cabeceras,'Situacion_Diagnostica']);
    assert.equal(perfil.proyectarLibro(bien,hoja,{},tsv).fila,tsv);
    for(const valor of ['',...perfil.situaciones]) {
        const d = {situacionDiagnostica:valor};
        if(valor) assert.ok(perfil.proyectarLibro(bien,hoja,d,tsv).error);
        const salida = perfil.proyectarLibro(perfil07,hoja,d,tsv);
        assert.equal(salida.fila,tsv+'\t'+valor);
        X.utils.sheet_add_aoa(ws,[salida.fila.split('\t')],{origin:-1});
    }
    assert.ok(perfil.proyectarLibro(perfil07,hoja,{situacionDiagnostica:'incierta'},tsv).error);
}
const vuelta = guardarAbrir(plantilla);
for(const hoja of perfil.hojas) {
    assert.deepEqual(X.utils.sheet_to_json(vuelta.Sheets[hoja],{defval:''}).map(r=>r.Situacion_Diagnostica),['',...perfil.situaciones]);
}
plantilla.Sheets.LES=original;
assert.ok(inspeccionar(X,plantilla).error);
console.log('PASS REU-07, cinco hojas, dos anchos, situación independiente y rechazo de mezcla');

// REU-08. Contrato de la captura real y lectura longitudinal en el mismo módulo que la interfaz.
import vm from 'node:vm';
const entorno=vm.createContext({ HubTools:{reumaProfile:perfil,normalizer:{}} });
for (const fichero of ['fieldNormalizer','reumaAnalitica']) {
    vm.runInContext(fs.readFileSync(new URL('../modules/'+fichero+'.js', import.meta.url),'utf8'),entorno);
}
const {agrupar,diferencias,resumen}=entorno.HubTools.analiticaReuma;
const {lab}=perfil;
const nueva=X.read(fs.readFileSync(new URL('../data/ReumaNEXus_REU08_REVISION.xlsx',import.meta.url)));
const perfil08=inspeccionar(X,nueva);
assert.equal(perfil08.version,perfil.manual);
assert.equal(lab.cabeceras.length,693);
const datos08={Acto_ID:'actoA',Sangre_ID:'sA',Sangre_Fecha:'2026-09-10',Sangre_Hora:'09:45',
    PCR_Estado:'Exacto',Filtrado_Estado:'≥',Filtrado:'90',Filtrado_Metodo:'CKD-EPI',
    Hemograma_Anemia:'SI',Orina_ID:'oA',Orina_Fecha:'2026-09-12',Sedimento_Hematuria:'SI',
    Proteinuria_Metodo:'24 h',Proteinas_24h_Estado:'Exacto',Proteinas_24h:'0'};
const visita08={analiticaManual:datos08,pcr:'2.4',pcrUnit:'mg/dL'};
for(const hoja of perfil.hojas) {
    const ws=nueva.Sheets[hoja];
    assert.deepEqual(X.utils.sheet_to_json(ws,{header:1})[0],lab.cabeceras);
    for(const libro of [bien,perfil07]) assert.ok(perfil.proyectarLibro(libro,hoja,visita08,tsv).error);
    const fila=perfil.proyectarLibro(perfil08,hoja,visita08,tsv).fila.split('\t');
    assert.equal(fila.length,lab.cabeceras.length);
    X.utils.sheet_add_aoa(ws,[fila],{origin:-1});
}
const leido08=guardarAbrir(nueva);
for(const hoja of perfil.hojas) {
    const r=X.utils.sheet_to_json(leido08.Sheets[hoja])[0];
    for(const [k,v] of Object.entries(datos08)) assert.equal(r[k],v);
}
for (const cambio of [
    {Orina_Fecha:'2026-02-31'}, {Sangre_Hora:'25:11'}, {Sangre_Revisada_ID:'sA'},
    {Hemograma_Sin_hallazgos:'SI'}, {Sedimento_No_realizado:'SI'}, {Filtrado:'-1'},
    {Proteinas_24h:''}, {Proteinuria_Metodo:'Cociente'}, {Filtrado_Estado:'Pendiente'},
    {PCR_Estado:'<',PCR_Limite:'5'}, {Acto_ID:'=SUM(1)'}, {Otro:'sin destino'}
]) assert.ok(lab.validar({...datos08,...cambio},visita08),JSON.stringify(cambio));
nueva.Sheets.AR=plantilla.Sheets.AR;
assert.ok(inspeccionar(X,nueva).error);
const sangreA={Acto_ID:'actoA',Sangre_ID:'sA',Sangre_Fecha:'2026-09-10',PCR:'2,4',PCR_Unidad:'mg/dL',PCR_Estado:'Exacto'};
const sangreB={...sangreA,Acto_ID:'actoB',Sangre_ID:'sB',Sangre_Fecha:'2026-12-20',PCR:'18',PCR_Unidad:'mg/L'};
const serie=(...filas)=>agrupar(filas,'Sangre').muestras;
const revisionA={Acto_ID:'actoC',Sangre_Revisada_ID:'sA'};
assert.equal(serie(sangreB,sangreA,revisionA,sangreA).length,2);
assert.match(diferencias(serie(sangreA,sangreB,revisionA))[0],/24 → 18 mg\/L \(-6\)/);
assert.equal(agrupar([revisionA],'Sangre').sinVinculo,1);
assert.ok(serie(sangreA,{...sangreA,PCR:18}).every(m=>m.conflicto));
for(const distinto of [{PCR_Unidad:''},{PCR:'',PCR_Estado:'<',PCR_Limite:'5'},{Sangre_Fecha:''},{Sangre_Fecha:sangreA.Sangre_Fecha}])
    assert.doesNotMatch(diferencias(serie(sangreA,{...sangreB,...distinto})).join(' '),/→/);
assert.match(resumen({...sangreB,PCR:'',PCR_Estado:'<',PCR_Limite:'5'})[0],/PCR < 5 mg\/L/);
assert.equal(serie(sangreA,{...sangreB,Sangre_Fecha:sangreA.Sangre_Fecha}).length,2);
const hueco={Acto_ID:'actoD',Sangre_ID:'sD',Sangre_Fecha:'2026-11-02',VSG:'12'};
assert.doesNotMatch(diferencias(serie(sangreA,sangreB,hueco)).join(' '),/→/);
const orinaA={Acto_ID:'actoA',Orina_ID:'oA',Orina_Fecha:'2026-09-12',Cociente_PC:'20',Cociente_PC_Unidad:'mg/g'};
const orinaB={...orinaA,Acto_ID:'actoB',Orina_ID:'oB',Orina_Fecha:'2026-12-02',Cociente_PC_Unidad:'mg/mmol'};
assert.doesNotMatch(diferencias(agrupar([orinaA,orinaB],'Orina').muestras).join(' '),/→/);
assert.match(agrupar([{PCR_LES:'7'}],'Sangre').historicos[0].items[0].literal,/7 mg\/L/);
assert.equal(lab.fecha(45292),'2024-01-01');
assert.equal(lab.hora(.5),'12:00');
console.log('PASS REU-08 en las cinco hojas, muestras, límites, huecos, conflictos y conversiones');
