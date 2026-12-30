'use strict';
// Vista derivada. No modifica libros ni código. Los grupos solo ayudan a buscar.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const R=require(path.join(root,'modules/reumaR17.js'));
const X=require(path.join(root,'vendor/sheetjs/xlsx.full.min.js'));
const hojas=R.hojas;
assert.equal(R.version,'reuma-r17');
const posiciones=new Map();
for(const h of hojas) R.cabeceras[h].forEach((clave,i)=>{
 if(!posiciones.has(clave)) posiciones.set(clave,{clave,...Object.fromEntries(hojas.map(h=>[h,null]))});
 const row=posiciones.get(clave);
 assert.equal(row[h],null);
 row[h]=i+1;
});
const notas={
 ID_Paciente:'CIP textual obligatorio. Conservar ceros iniciales.',
 Acto_ID:'Identificador del acto dentro de la historia del paciente y la hoja.',
 Acto_Anterior_ID:'Enlace con el acto anterior. Vacío en el primero.',
 Sangre_ID:'Identificador de muestra, distinto del identificador del acto.',
 Orina_ID:'Identificador de muestra, distinto del identificador del acto.',
 Sangre_Fecha:'Fecha de la muestra de sangre, independiente de la visita.',
 Orina_Fecha:'Fecha de la muestra de orina, independiente de la visita.',
 PCR:'Resultado original. Consultar PCR_Unidad antes de comparar.',
 PCR_Unidad:'Unidad declarada del resultado PCR. No deducir a partir del centro.',
 Cociente_PC:'Consultar Cociente_PC_Unidad y Proteinuria_Metodo.',
 Medicacion_Lineas:'Número de líneas registradas en el acto. No equivale al número de tratamientos vigentes.',
 NAD_Total:'Recuento en el subconjunto de 28 articulaciones.',
 NAT_Total:'Recuento en el subconjunto de 28 articulaciones.',
 DAPSA_NAD68:'Recuento ampliado de dolor en APs.',
 DAPSA_NAT66:'Recuento ampliado de tumefacción en APs. Excluye caderas.',
 SLICC_SDI:'Conservar el total vacío si el registro está incompleto.',
 ESSDAI_Result:'Conservar el total vacío si el registro está incompleto.',
 BASFI_Result:'Media de los diez ítems cuando se han contestado todos.',
 BASDAI_P6:'Duración registrada en horas. Se admiten fracciones.',
 SLEDAI_2K:'Distinguir puntuación pendiente de cero confirmado.'
};
const med={
 Episodio_ID:'Enlaza decisiones del mismo episodio entre actos.',
 Fecha_Efectiva:'Fecha de efecto de la decisión, distinta de la fecha de registro.',
 Duracion_Cantidad:'Consultar la unidad de la misma línea.',
 Duracion_Unidad:'Vacío e indeterminada son estados diferentes.',
 Fin_Previsto:'Último día incluido en la pauta.',
 Solicitud_FH:'Selección expresa. La comunicación no acredita validación.',
 Efectos_Adversos:'Solo el «Sí» genera un evento de la línea.',
 Detalle_Efectos:'Texto literal de la línea, sin inferir causalidad.',
 Finalidad:'Campo exclusivo de la hoja de Sjögren.',
 Adherencia:'Asociada a la decisión Mantener.',
 Decision:'La ausencia de acción no equivale a una nueva decisión.'
};
const grupos=[
 [/^(ID_Paciente|Nombre_Paciente|Fecha_Nacimiento|Sexo|Fecha_Visita|Tipo_Visita|Profesional|Acto_|Diagnostico_|Codigo_|Situacion_Diagnostica)/,'Identificación y acto'],
 [/^Medicacion_/,'Medicación del acto'],
 [/^(NAD|NAT|DACT_|Dactilitis|Entesitis|Otras_Entesitis|DAPSA_NA)/,'Exploración articular'],
 [/^(T3_SJ_(Schirmer|Tincion)|Test_Schirmer|Tincion_Ocular)/,'Pruebas oculares'],
 [/^(HAQ|MDHAQ|RAPID3|BASFI|BASDAI|ESSPRI|EVA)/,'Cuestionarios y escalas'],
 [/^(ACR_|CDAI|DAS28|SDAI|CASPAR|DAPSA|LEI|MDA|PASI|BSA|ASAS|ASDAS|ESSDAI|SLEDAI|SLICC)/i,'Índices y criterios'],
 [/^(AF_|Comorbilidad|Toxico|Sin_Cambios_Comorbilidades)/,'Antecedentes y comorbilidad'],
 [/^(Estado_Prebiologico|Observaciones_Prebiologico|TB_|VHB_|VHC_|VIH_)/,'Cribado y prebiológico'],
 [/^(Sangre|Orina|PCR|VSG|Sedimento|Hemograma|Hemoglobina|Colesterol|Creatinina|Filtrado|Trigliceridos|Plaquetas|Leucocitos|Otros_Hallazgos_Analitica|Cociente|Proteinas|Proteinuria|Proteinograma|ANA|FR|APCC|HLA|C3|C4|Anti|Crioglobulinas)/,'Analítica y muestras'],
 [/^(T3_LES_|LES_|Brote)/,'Registro de lupus'],
 [/^T3_SJ_/,'Registro de Sjögren']
];
const datos=[...posiciones.values()];
const frecuencia={};
for(const row of datos){
 const k=row.clave,n=hojas.filter(h=>row[h]!=null).length;
 frecuencia[n]=(frecuencia[n]||0)+1;
 const m=k.match(/^(Med|Previo)_([0-9]+)_(.+)$/);
 let nota=notas[k];
 if(m){
   const [,tipo,id,campo]=m;
   row.grupo=tipo==='Med'?'Medicación del acto':'Tratamientos previos';
   nota=tipo==='Med'?'Línea '+id+' de 18. '+(med[campo]||'Dato de la misma línea de prescripción.'):'Previo '+id+' de 9 en anamnesis. No inicia un episodio.';
 } else row.grupo=grupos.find(([re])=>re.test(k))?.[1]||'Otros campos de la visita';
 if(!nota && R.art03Columnas.includes(k))nota='ART-03. Localización adicional de APs. No deducir la marca a partir del total.';
 if(!nota && /^T3_SJ_(Schirmer|Tincion)_/.test(k))nota=(k.includes('_OD_')?'Ojo derecho':'Ojo izquierdo')+'. Mantener fecha, método, resultado y unidad del mismo ojo.';
 if(!nota && /^sledai|^slicc|^essdai/.test(k))nota='Conservar el desglose original. Un vacío no equivale a cero.';
 row.nota=nota|| (n===5?'Presente en las cinco hojas.':n===1?'Exclusiva de la hoja indicada.':'Compartida por '+n+' hojas.');
}
for(const fichero of ['ReumaNEXus_R17.xlsx','ReumaNEXus_R17_DEMO.xlsx']){
 const w=X.read(fs.readFileSync(path.join(root,'data',fichero)),{sheetRows:1});
 for(const h of hojas){
  const campos=datos.filter(r=>r[h]!=null).sort((a,b)=>a[h]-b[h]).map(r=>r.clave);
  const fila=X.utils.sheet_to_json(w.Sheets[h],{header:1})[0];
  assert.deepEqual(campos,R.cabeceras[h]);
  assert.deepEqual(campos,fila);
  campos.forEach((k,i)=>assert.equal(posiciones.get(k)[h],i+1));
 }
 console.error('OK',fichero);
}
// Los tipos describen el transporte del perfil, no validación clínica ni formato de celda de Excel.
const P=require(path.join(root,'modules/reuma_visit_profile.js')),lab=P.lab;
const perfil=new Map([...P.campos,P.columnaSituacion].map(c=>[c.destino,c]));
const leer=f=>fs.readFileSync(path.join(root,f),'utf8');
const referencias=[
 ['Consulta', ['Campos','Clinica','Escalas',''].map(n=>'modules/reumaConsulta'+n+'.js')],
 ['Panel',['scripts/script_dashboard.js','scripts/reuma_patient_read_port.js']],
 ['Estadísticas',['scripts/script_estadisticas.js','scripts/reuma_population_read_port.js']]
].map(([n,files])=>[n,new Set(files.flatMap(f=>leer(f).replace(/^\s*\/\/.*$/gm,'').match(/[a-zA-Z_]\w*/g)||[]))]);
const adaptador=leer('modules/r17/adaptador2c.js');
const directo=['Acto_ID','Acto_Anterior_ID','ID_Paciente','Profesional','Nombre_Paciente','Fecha_Visita','Medicacion_Observaciones','Medicacion_Lineas'];
const cnt={};
for(const row of datos){
 const k=row.clave, src=k==='AF_Espondiloartritis'?'AF_Artritis':k;
 const p=perfil.get(src), tx=k.match(/^(Med|Previo)_(\d+)_(.+)$/);
 const medida=lab.medidas.find(m=>[m.valor,m.clave,m.estado].includes(k));
 let tipo=({codigo:'Código',literal:'Literal',numero:'Número',fecha:'Fecha'})[p?.tipo]||'Texto TSV · subtipo pendiente';
 let unidad=p?.unidad==='@pcr_unidad'?'Ver PCR_Unidad':p?.unidad||'';
 let origen='Perfil de visita · reuma_visit_profile.js → puente.js · '+src;
 let consumidores='Historia R17 · deFila (datos adicionales)';
 const usos=referencias.filter(([,set])=>set.has(k)).map(([n])=>n);
 if(tx){
   const [,b,i,c]=tx;
   assert(adaptador.includes("'"+c+"'"));
   origen=(b==='Med'?'Línea de medicación ':'Tratamiento previo ')+i+' · adaptador2c.js · '+c;
   consumidores='Historia R17 · deFila → '+(b==='Med'?'líneas':'previos')+' · posición '+i;
   tipo=['Fecha_Efectiva','Fin_Previsto'].includes(c)?'Fecha':c==='Duracion_Cantidad'?'Entero positivo':c==='Episodio_ID'?'Identificador textual':['Familia','Decision','Solicitud_FH','Duracion_Unidad'].includes(c)?'Código':'Literal';
   if(c==='Duracion_Cantidad')unidad='Ver Med_'+i+'_Duracion_Unidad';
   if(c.endsWith('Dosis'))unidad='Sin unidad separada · respetar el literal';
 }else if(directo.includes(k)){
   origen='Acto · puente.js → adaptador2c.js';
   consumidores='Historia R17 · deFila → acto';
   tipo=k==='Fecha_Visita'?'Fecha':k==='Medicacion_Lineas'?'Entero':k==='ID_Paciente'||k.endsWith('_ID')?'Identificador textual':'Literal';
   if(k==='Medicacion_Lineas')unidad='líneas';
 }else if(/^(NAD_|NAT_|NAD28$|NAT28$|DAPSA_NA[DT]\d+$)/.test(k)){
   origen='Homúnculo · r17/clinica.js';
   if(/(Total|\d{2})$/.test(k)){tipo='Recuento';unidad='articulaciones'}else tipo='Código (SI/NO o vacío)';
   if(!usos.includes('Consulta')&&/^(NAD_|NAT_)/.test(k))usos.push('Consulta (mapa articular)');
 }else if(medida||lab.columnas.includes(k)||k==='PCR_Unidad'){
   origen='Analítica · reuma_visit_profile.js y reumaAnalitica.js';
   if(medida&&k!==medida.estado){
     tipo=k.endsWith('_Limite')?'Número límite':'Número';
     unidad=medida.unidad||'Ver '+medida.clave+'_Unidad';
   }else tipo=k.endsWith('_Fecha')?'Fecha':k.endsWith('_Hora')?'Hora':k.endsWith('_ID')?'Identificador textual':'Código';
   if(medida&&!usos.includes('Analítica'))usos.push('Analítica (medidas)');
 }else if(k.startsWith('T3_SJ_')){
   origen='Visita · reumaSjogrenVisita.js';
   tipo=k.endsWith('_Fecha')?'Fecha':k.endsWith('_Resultado')?'Número':'Selección';
   if(tipo==='Número')unidad='Ver '+k.replace(/Resultado$/,'Unidad');
 }else if(k.startsWith('T3_LES_')){
   origen='Visita · reumaLesVisita.js';
   tipo=/^T3_LES_(Fecha_Diagnostico|Fecha_Ultimo_Brote|Fin_Ultimo_Brote|Inicio_Brote_Actual)$/.test(k)?'Fecha':'Selección';
 }else if(/^(TB_IGRA|TB_Mantoux|VHB_Resumen|VHC_AntiVHC|VIH_Cribado)/.test(k)){
   origen='Cribado · reumaCribado.js';
   tipo=k.endsWith('_Profilaxis')?'Sí o vacío':'Selección';
 }
 if(k==='DAPSA_Categoria'){
   assert(leer('modules/formController.js').includes("getElementById('dapsaCategoria')?.textContent"));
   tipo='Categoría textual';
   origen='formController.js · dapsaCategoria.textContent → puente.js';
   row.nota+=' El perfil genérico asigna número por el prefijo DAPSA_. La captura lee una etiqueta textual. No convertir a número.';
 }
 if(/^T3_(LES|SJ)_/.test(k))usos.push('Restauración de visita específica');
 if(/^(BASFI_P|BASDAI_P|DACT_|Entesitis_|slicc|essdai|sledai)/.test(k)&&!usos.includes('Consulta'))usos.push('Consulta (grupo de controles)');
 if(lab.hem.includes(k)||lab.sed.includes(k)||/^(Sangre|Orina)_/.test(k))usos.push('Analítica (muestras)');
 if(k==='BASDAI_P6'){unidad='h';origen+=' · primera_visita.html #basdaiP6'}
 if(unidad.startsWith('Ver ')){
   const par=posiciones.get(unidad.slice(4));
   assert(par&&hojas.every(h=>!row[h]||par[h]),k);
 }
 if(!unidad)unidad=['Número','Entero positivo','Número límite','Recuento'].includes(tipo)?'No documentada':'Sin unidad declarada';
 if(usos.length)consumidores+=' · Referencias en código: '+usos.join(', ');
 else if(consumidores.endsWith('(datos adicionales)'))consumidores+=' · uso específico por confirmar';
 Object.assign(row,{tipo,unidad,origen,consumidores});
 cnt[tipo]=(cnt[tipo]||0)+1;
}
console.error(cnt,datos.filter(r=>r.unidad==='No documentada').length,datos.filter(r=>r.consumidores.includes('por confirmar')).length);
process.stdout.write(JSON.stringify(datos) + "\n");
