'use strict';
// Vista derivada. No modifica libros ni código. REU-21: metadatos documentales
// con anclas textuales; una referencia no acredita QA clínica.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const R=require(path.join(root,'modules/reumaR17.js'));
const X=require(path.join(root,'vendor/sheetjs/xlsx.full.min.js'));
const hojas=R.hojas;
assert.equal(R.version,'reuma-r17');
const cacheLineas=new Map();
function lineas(rel){
  if(!cacheLineas.has(rel)){
    try { cacheLineas.set(rel,fs.readFileSync(path.join(root,rel),'utf8').split(/\r?\n/)); }
    catch(e){ if(e.code!=='ENOENT')throw e; cacheLineas.set(rel,[]); }
  }
  return cacheLineas.get(rel);
}
function lineaDe(rel,fragmento){
  const ls=lineas(rel),i=ls.findIndex(l=>l.includes(fragmento));
  if(i<0){console.error('Referencia documental pendiente:',rel,fragmento);return null;}
  return rel+':'+(i+1);
}
// Anclas por contenido, no por posición fija; si desaparecen no se confirma el metadato.
const CITAS={
  evaGlobalP:["primera_visita.html","<label class=\"nx-campo__etiqueta\" for=\"evaGlobal\">EVA Global del Paciente (0-10):</label>"],
  evaDolorP:["primera_visita.html","<label class=\"nx-campo__etiqueta\" for=\"evaDolor\">EVA Dolor (0-10):</label>"],
  evaFatigaS:["seguimiento.html","<label for=\"evaFatiga\" class=\"nx-campo__etiqueta\">EVA Fatiga (0-10):</label>"],
  evaMedicoP:["primera_visita.html","EVA Médico (0-10)"],
  evaDolorLesP:["primera_visita.html","<label class=\"nx-campo__etiqueta\" for=\"evaDolorLes\"><i class=\"fas fa-hand-holding-heart\"></i> EVA Dolor (0-10):</label>"],
  evaFatigaLesP:["primera_visita.html","<label class=\"nx-campo__etiqueta\" for=\"evaFatigaLes\"><i class=\"fas fa-battery-quarter\"></i> EVA Fatiga (0-10):</label>"],
  evaGlobalLesP:["primera_visita.html","<label class=\"nx-campo__etiqueta\" for=\"evaGlobalLes\"><i class=\"fas fa-chart-pie\"></i> EVA Global (0-10):</label>"],
  evaSeqOralP:["primera_visita.html","EVA Sequedad oral (0-10)"],
  evaSeqOcularP:["primera_visita.html","EVA Sequedad ocular (0-10)"],
  evaFatigaSjP:["primera_visita.html","<label class=\"nx-campo__etiqueta\" for=\"evaFatigaSjogren\"><i class=\"fas fa-battery-quarter\"></i> EVA Fatiga (0-10):</label>"],
  evaDolorSjP:["primera_visita.html","<label class=\"nx-campo__etiqueta\" for=\"evaDolorSjogren\"><i class=\"fas fa-hand-holding-heart\"></i> EVA Dolor (0-10):</label>"],
  evaGlobalSjP:["primera_visita.html","<label class=\"nx-campo__etiqueta\" for=\"evaGlobalSjogren\"><i class=\"fas fa-chart-pie\"></i> EVA Global (0-10):</label>"],
  asdasDolorP:["primera_visita.html","Dolor de Espalda (EVA 0-10)"],
  asdasRigidezP:["primera_visita.html","Duración Rigidez Matutina (EVA 0-10)"],
  haqEscala:["primera_visita.html","dificultad para cada actividad. Puntuación 0-3 (0=sin dificultad, 3=incapaz)</p>"],
  mdhaqEscala:["modules/cuestionarios.js","0 = Sin dificultad"],
  rapid3Escala:["primera_visita.html","Puntuación 0-30"],
  acrEscala:["primera_visita.html","Puntuación ACR/EULAR: <span id=\"puntuacionACREULAR\"></span>/10 puntos. <span"],
  casparPuntos:["primera_visita.html","Puntuación CASPAR: <span id=\"puntuacionCASPAR\">0</span> puntos. <span id=\"resultadoCASPAR\""],
  dactilitis20:["docs/reuma/CONTINUIDAD_REUMANEXUS.md","Los veinte dedos"],
  dactilitisLista:["modules/homunculus.js","const HOMUNCULUS_DACTILITIS = ["],
  leiEscala:["seguimiento.html","Score 0-6."],
  leiRegex:["modules/formController.js","const leiScore = /^[0-6]$/.test(leiLeido) ? leiLeido : '';"],
  mdaEscala:["docs/ORDEN_COLUMNAS_EXCEL_REUMA_V2.md","0-7"],
  mdaExport:["modules/exportManager.js","// definitivo y valor exactamente entero 0-7; nunca se inventa un recuento."],
  pasiEscala:["seguimiento.html","PASI Score (0-72)"],
  pasiCalc:["modules/scoreCalculators.js","pasiValue, 0, 72"],
  basdaiP1:["primera_visita.html","<label class=\"nx-campo__etiqueta\" for=\"basdaiP1\">P1. En la última semana, ¿cuánta fatiga (cansancio) ha sentido en conjunto? (0-10):</label>"],
  basdaiP2:["primera_visita.html","<label class=\"nx-campo__etiqueta\" for=\"basdaiP2\">P2. En la última semana, ¿cuánto dolor ha tenido en el cuello, la espalda o las caderas en conjunto? (0-10):</label>"],
  basdaiP3:["primera_visita.html","<label class=\"nx-campo__etiqueta\" for=\"basdaiP3\">P3. En la última semana, ¿cuánto dolor o hinchazón ha tenido en las demás articulaciones (distintas del cuello, la espalda y las caderas)? (0-10):</label>"],
  basdaiP4:["primera_visita.html","<label class=\"nx-campo__etiqueta\" for=\"basdaiP4\">P4. En la última semana, ¿cuánta molestia ha sentido en zonas sensibles al tacto o a la presión? (0-10):</label>"],
  basdaiP5:["primera_visita.html","<label class=\"nx-campo__etiqueta\" for=\"basdaiP5\">P5. En la última semana, ¿qué intensidad ha tenido su rigidez matutina al despertarse? (0-10):</label>"],
  basdaiRango:["modules/scoreCalculators.js","parseNumberInRange(datos.basdaiP1, 0, 10)"],
  basdaiMedia:["modules/scoreCalculators.js","const basdai = calculateMean([p1, p2, p3, p4, (p5 + p6Scaled) / 2]);"],
  basfiRango:["docs/CONTRATO_DATOS_REUMA_V2.md","BASFI_P1"],
  basfiMedia:["docs/CONTRATO_DATOS_REUMA_V2.md","media de los 10, 1 decimal"],
  esspriSeq:["primera_visita.html","ESSPRI — Sequedad (0-10)"],
  esspriFat:["primera_visita.html","ESSPRI — Fatiga (0-10)"],
  esspriDol:["primera_visita.html","ESSPRI — Dolor (0-10)"],
  esspriMedia:["modules/scoreCalculators.js","media de sequedad, dolor y fatiga (0-10)"],
  actMed:["primera_visita.html","Actividad global médico (0-10)"],
  actPac:["primera_visita.html","Actividad global paciente (0-10)"],
  sledaiPuntos:["modules/scoreCalculators.js","Suma ponderada"],
  sliccPuntos:["modules/scoreCalculators.js","Entrada estructurada por dominios/subtotales"],
  sliccPeso:["modules/scoreCalculators.js","suma += valor * peso"],
  essdaiPuntos:["modules/scoreCalculators.js","12 dominios con niveles 0-3 y pesos específicos"],
  contratoScores:["docs/CONTRATO_DATOS_REUMA_V2.md","Scores de actividad por patología"],
  formulaDAPSA:["modules/scoreCalculators.js","const dapsa ="],
  formulaDAS28CRP:["modules/scoreCalculators.js","(0.56 * Math.sqrt(nad28)) + (0.28 * Math.sqrt(nat28)) + (0.36 * Math.log(resolucion.value + 1)) + (0.014 * eva) + 0.96,"],
  formulaDAS28ESR:["modules/scoreCalculators.js","(0.56 * Math.sqrt(nad28)) + (0.28 * Math.sqrt(nat28)) + (0.70 * Math.log(Math.max(vsg, 1))) + (0.014 * eva),"],
  formulaCDAI:["modules/scoreCalculators.js","const cdai ="],
  formulaSDAI:["modules/scoreCalculators.js","const sdai ="],
  formulaASDAS:["modules/scoreCalculators.js","0.121 * dolorEspalda"],
  c3Html:["primera_visita.html","<input class=\"nx-campo__control\" type=\"number\" id=\"complementoC3\" step=\"0.1\" placeholder=\"Nivel C3\">"],
  c4Html:["primera_visita.html","<input class=\"nx-campo__control\" type=\"number\" id=\"complementoC4\" step=\"0.1\" placeholder=\"Nivel C4\">"],
  c3SjHtml:["primera_visita.html","<input class=\"nx-campo__control\" type=\"number\" id=\"complementoC3Sjogren\" step=\"0.1\" placeholder=\"Nivel C3\">"],
  c4SjHtml:["primera_visita.html","<input class=\"nx-campo__control\" type=\"number\" id=\"complementoC4Sjogren\" step=\"0.1\" placeholder=\"Nivel C4\">"],
  tipoVisitaNav:["script.js","switch (texto(f.Tipo_Visita).toLowerCase()) {"],
  tipoVisitaR17:["modules/r17/adaptador2c.js","fila.Tipo_Visita ??="],
  tipoVisitaData:["modules/dataManager.js","tipoVisita: visit.Tipo_Visita ?? visit.tipoVisita"],
  afConsulta:["modules/reumaConsultaCampos.js","bloque('antecedentesFamiliares'"],
  afPuente:["modules/r17/puente.js","AF_Espondiloartritis"],
  comConsulta:["modules/reumaConsultaCampos.js","bloque('comorbilidad'"],
  comClinicaGota:["modules/r17/clinica.js","Comorbilidad_Gota"],
  extraArtConsulta:["modules/reumaConsultaCampos.js","bloque('extraArticular'"],
  extraArtClinica:["modules/r17/clinica.js","extraArticular:'sinCambiosManifestaciones'"],
  toxForm:["modules/formController.js","Toxico_Tabaco"],
  toxRecogerBase:["modules/formController.js","toxicos[clave] ="],
  toxRecogerDesc:["modules/formController.js","toxicos[clave + '_desc']"],
  toxConsulta:["modules/reumaConsultaCampos.js","columnasAntecedentes.toxicos"],
  toxConsultaDesc:["modules/reumaConsultaCampos.js","columna + '_Desc'"],
  toxExportTabacoDesc:["modules/exportManager.js","tox['tabaco_desc']"],
  toxExportAlcoholDesc:["modules/exportManager.js","tox['alcohol_desc']"],
  toxExportDrogasDesc:["modules/exportManager.js","tox['drogas_desc']"],
  haqFormP:["modules/formController.js","const haqVestirse = document.querySelector('.haq-score[data-category=\"1\"]')?.value || '';"],
  haqFormS:["modules/formController.js","const haqVestirse = document.querySelector('.haq-score[data-category=\"1\"]')?.value || '';"],
  haqConsulta:["modules/reumaConsultaClinica.js","fila['HAQ_' + nombre]"],
  haqAyudaForm:["modules/formController.js","const haqAyudas = [...document.querySelectorAll('.haq-aid')]"],
  haqAyudaExport:["modules/exportManager.js","const haq = ['1', '2', '3', '4', '5', '6', '7', '8'].map((categoria) => (haqAyudas.indexOf(categoria) !== -1 ? 'SI' : ''));"],
  haqAyudaConsulta:["modules/reumaConsultaClinica.js","HAQ_Ayuda_"],
  mdhaqCuestionarios:["modules/cuestionarios.js","const mdhaqIds = Object.freeze(MDHAQ_ITEMS.map(q => 'mdhaq' + q.item.toUpperCase()));"],
  mdhaqFormP:["modules/formController.js","globalThis.NexusCuestionarios.mdhaq.ids.forEach(id => {"],
  mdhaqFormS:["modules/formController.js","globalThis.NexusCuestionarios.mdhaq.ids.forEach(id => {"],
  mdhaqConsulta:["modules/reumaConsultaClinica.js","MDHAQ_"],
  extraARConsulta:["modules/reumaConsultaClinica.js","bloqueCasillas(fila, 'extraArticularAR'"],
  extraARFormP:["modules/formController.js","document.querySelectorAll('[data-nx-bloque=\"extraArticularAR\"] .extraarticular-ar').forEach(cb => {"],
  leiConsulta:["modules/reumaConsultaClinica.js","bloqueCasillas(fila, 'lei'"],
  psoSistForm:["modules/formController.js","const psoriasisSistemicosEntries = diagnosticoPrimario === 'aps' ? collectTreatmentEntries('psoriasisSistemicoSelect', 'psoriasisSistemicoDose', null) : [];"],
  psoTopForm:["modules/formController.js","const psoriasisTopicosEntries = diagnosticoPrimario === 'aps' ? collectTreatmentEntries('psoriasisTopicoSelect', 'psoriasisTopicoDose', 'psoriasisTopicosExtras') : [];"],
  psoFotoForm:["modules/formController.js","const psoriasisFototerapiasEntries = diagnosticoPrimario === 'aps' ? collectTreatmentEntries('psoriasisFototerapiaSelect', 'psoriasisFototerapiaDose', 'psoriasisFototerapiasExtras') : [];"],
  psoSistConsulta:["modules/reumaConsulta.js","Psoriasis_Sistemico"],
  psoTopConsulta:["modules/reumaConsulta.js","Psoriasis_Topico"],
  psoFotoConsulta:["modules/reumaConsulta.js","Psoriasis_Fototerapia"],
  psoSistExport:["modules/exportManager.js","const item = getTreatmentSlotExport(psoriasisSistemicos, slot);"],
  psoTopExport:["modules/exportManager.js","const psoriasisTopicos = slotsTratamiento(getTreatmentEntriesExport(datos.psoriasisTopicosEntries));"],
  psoFotoExport:["modules/exportManager.js","const psoriasisFototerapias = slotsTratamiento(getTreatmentEntriesExport(datos.psoriasisFototerapiasEntries));"],
  cribadoFormP:["modules/formController.js","cribado: HubTools.cribado.recoger(),"],
  cribadoFormS:["modules/formController.js","cribado: HubTools.cribado.recoger(),"],
  cribadoConsulta:["modules/reumaConsulta.js","HubTools.cribado.restaurar(f)"],
  cribadoProyeccion:["modules/reuma_visit_profile.js","celdas.push(...cribado.columnas.map(k => detalle[k] || ''));"],
  cribadoRecogerBase:["modules/reumaCribado.js","out[k]="],
  cribadoRecoger:["modules/reumaCribado.js","if(k.startsWith('TB_'))out[k+'_Profilaxis']=v==='Positivo con profilaxis'?'Sí':'';"],
  cocienteDef:["modules/reuma_visit_profile.js","unidadesCociente = ['mg/g','mg/mmol','g/g']"],
  cocienteVal:["modules/reuma_visit_profile.js","unidadesCociente.includes"],
  proteinuriaDef:["modules/reuma_visit_profile.js","metodos = ['24 h','Cociente','Pendiente','No realizado']"],
  proteinuriaVal:["modules/reuma_visit_profile.js","if (a.Proteinuria_Metodo && !metodos.includes(a.Proteinuria_Metodo)) return 'Método de proteinuria no válido';"],
  analiticaLab:["modules/reumaAnalitica.js","'Proteinuria_Metodo','Cociente_PC_Unidad'"],
  frHistorico:["modules/reumaCabecera.js","leer(actos, 'FR_Sjogren')"],
  frActual:["modules/reumaCabecera.js","frSjogren:"],
  frExport:["modules/exportManager.js","getExportValue(datos, ['frSjogren', 'FR_Sjogren'], ''),"]
};
const citado=new Map();
function cita(id){
  if(!citado.has(id)){
    const [rel,frag]=CITAS[id];
    citado.set(id,lineaDe(rel,frag));
  }
  return citado.get(id);
}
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

// Unidades y escalas documentadas en UI/contrato/código; cada regla exige cita literal.
const UNIDADES={
  EVA_Dolor:{u:'escala 0-10',f:['evaDolorP']},
  EVA_Fatiga:{u:'escala 0-10',f:['evaFatigaS']},
  EVA_Global:{u:'escala 0-10',f:['evaGlobalP']},
  EVA_Medico:{u:'escala 0-10',f:['evaMedicoP']},
  EVA_Dolor_LES:{u:'escala 0-10',f:['evaDolorLesP']},
  EVA_Fatiga_LES:{u:'escala 0-10',f:['evaFatigaLesP']},
  EVA_Global_LES:{u:'escala 0-10',f:['evaGlobalLesP']},
  EVA_Dolor_Sjogren:{u:'escala 0-10',f:['evaDolorSjP']},
  EVA_Fatiga_Sjogren:{u:'escala 0-10',f:['evaFatigaSjP']},
  EVA_Global_Sjogren:{u:'escala 0-10',f:['evaGlobalSjP']},
  EVA_Sequedad_Oral:{u:'escala 0-10',f:['evaSeqOralP']},
  EVA_Sequedad_Ocular:{u:'escala 0-10',f:['evaSeqOcularP']},
  ASDAS_Dolor_Espalda:{u:'escala 0-10',f:['asdasDolorP']},
  ASDAS_Duracion_Rigidez:{u:'escala 0-10',f:['asdasRigidezP']},
  HAQ_Total:{u:'escala 0-3 (media)',f:['haqEscala']},
  RAPID3_Score:{u:'escala 0-30',f:['rapid3Escala']},
  ACR_Total:{u:'puntos 0-10',f:['acrEscala']},
  CASPAR_Puntuacion:{u:'puntos',f:['casparPuntos']},
  Dactilitis_Total:{u:'recuento 0-20 dedos',f:['dactilitis20','dactilitisLista']},
  LEI_Score:{u:'puntos 0-6',f:['leiEscala','leiRegex']},
  MDA_Criterios_Cumplidos:{u:'criterios 0-7',f:['mdaEscala','mdaExport']},
  PASI_Score:{u:'escala 0-72',f:['pasiEscala','pasiCalc']},
  BASDAI_P1:{u:'escala 0-10',f:['basdaiP1']},
  BASDAI_P2:{u:'escala 0-10',f:['basdaiP2']},
  BASDAI_P3:{u:'escala 0-10',f:['basdaiP3']},
  BASDAI_P4:{u:'escala 0-10',f:['basdaiP4']},
  BASDAI_P5:{u:'escala 0-10',f:['basdaiP5']},
  BASDAI_Result:{u:'puntuación 0-10 (cálculo BASDAI)',f:['basdaiRango','basdaiMedia']},
  BASFI_Result:{u:'escala 0-10 (media)',f:['basfiRango','basfiMedia']},
  ESSPRI_Sequedad:{u:'escala 0-10',f:['esspriSeq']},
  ESSPRI_Fatiga:{u:'escala 0-10',f:['esspriFat']},
  ESSPRI_Dolor:{u:'escala 0-10',f:['esspriDol']},
  ESSPRI_Result:{u:'escala 0-10 (media)',f:['esspriMedia']},
  Actividad_Global_Medico:{u:'escala 0-10',f:['actMed']},
  Actividad_Global_Paciente:{u:'escala 0-10',f:['actPac']},
  SLEDAI_2K:{u:'puntos (suma ponderada 24 ítems)',f:['sledaiPuntos']},
  SLICC_SDI:{u:'puntos (subtotales por dominio)',f:['sliccPuntos','sliccPeso']},
  ESSDAI_Result:{u:'puntos (12 dominios ponderados)',f:['essdaiPuntos']},
  CDAI_Result:{u:'puntuación (índice)',f:['contratoScores','formulaCDAI']},
  SDAI_Result:{u:'puntuación (índice)',f:['contratoScores','formulaSDAI']},
  DAS28_CRP_Result:{u:'puntuación (índice)',f:['contratoScores','formulaDAS28CRP']},
  DAS28_ESR_Result:{u:'puntuación (índice)',f:['contratoScores','formulaDAS28ESR']},
  DAPSA_Result:{u:'puntuación (índice)',f:['contratoScores','formulaDAPSA']},
  ASDAS_CRP_Result:{u:'puntuación (índice)',f:['contratoScores','formulaASDAS']},
  ASDAS_ESR_Result:{u:'puntuación (índice)',f:['contratoScores','formulaASDAS']}
};
for(let i=1;i<=10;i++) UNIDADES['BASFI_P'+i]={u:'escala 0-10',f:['basfiRango']};
for(const l of ['A','B','C','D','E','F','G','H','I','J']) UNIDADES['MDHAQ_'+l]={u:'escala 0-3 (ítem)',f:['mdhaqEscala']};

// Pendientes que dependen del centro: no se rellena unidad; se deja dato y responsable exactos.
const PENDIENTES={
  C3:{dato:'Unidad de C3 en el informe del laboratorio del centro (p. ej. mg/dL o g/L)',responsable:'Centro sanitario / laboratorio clínico',f:['c3Html']},
  C4:{dato:'Unidad de C4 en el informe del laboratorio del centro (p. ej. mg/dL o g/L)',responsable:'Centro sanitario / laboratorio clínico',f:['c4Html']},
  C3_Sjogren:{dato:'Unidad de C3 en Sjögren según el laboratorio del centro (p. ej. mg/dL o g/L)',responsable:'Centro sanitario / laboratorio clínico',f:['c3SjHtml']},
  C4_Sjogren:{dato:'Unidad de C4 en Sjögren según el laboratorio del centro (p. ej. mg/dL o g/L)',responsable:'Centro sanitario / laboratorio clínico',f:['c4SjHtml']}
};

// Usos específicos documentables: captura, relectura, cálculo o exportación con archivo:línea.
function usoDe(clave){
  if(clave==='Tipo_Visita') return {uso:'Navegación, relectura y conteo por acto',f:['tipoVisitaNav','tipoVisitaR17','tipoVisitaData']};
  if(/^AF_/.test(clave)){
    const f=[lineaDe('modules/formController.js',clave),'afConsulta'];
    if(clave==='AF_Espondiloartritis') f.push('afPuente');
    return {uso:'Captura y consulta · antecedentes familiares',f};
  }
  if(/^Comorbilidad_/.test(clave)){
    const f=[lineaDe('modules/formController.js',clave),'comConsulta'];
    if(clave==='Comorbilidad_Gota') f.push('comClinicaGota');
    return {uso:'Captura, consulta y cierre de bloque Sin cambios',f};
  }
  if(/^ExtraArticular_/.test(clave)) return {uso:'Captura, consulta y cierre de bloque Sin cambios',f:[lineaDe('modules/formController.js',clave),'extraArtConsulta','extraArtClinica']};
  if(/^Toxico_/.test(clave)){
    if(clave.endsWith('_Desc')){
      const exp=clave==='Toxico_Tabaco_Desc'?'toxExportTabacoDesc':clave==='Toxico_Alcohol_Desc'?'toxExportAlcoholDesc':'toxExportDrogasDesc';
      return {uso:'Captura, consulta y exportación · descripción de tóxico',f:['toxRecogerDesc',exp,'toxConsulta','toxConsultaDesc']};
    }
    return {uso:'Captura, consulta y exportación',f:[lineaDe('modules/formController.js',clave),'toxRecogerBase','toxConsulta']};
  }
  if(/^HAQ_Ayuda_/.test(clave)) return {uso:'Captura, cálculo HAQ-DI y consulta',f:[lineaDe('modules/exportManager.js',clave),'haqAyudaForm','haqAyudaExport','haqAyudaConsulta']};
  if(/^HAQ_/.test(clave)){
    const local='haq'+clave[4]+clave.slice(5).toLowerCase();
    return {uso:'Captura, cálculo HAQ-DI y consulta',f:[lineaDe('modules/reumaRecordatorios.js',clave),lineaDe('modules/formController.js',local),lineaDe('modules/formController.js',local+' ='),'haqConsulta']};
  }
  if(/^MDHAQ_/.test(clave)) return {uso:'Captura, cálculo RAPID3 y consulta',f:[lineaDe('modules/exportManager.js',clave),'mdhaqCuestionarios','mdhaqFormP','mdhaqFormS','mdhaqConsulta']};
  if(/^ExtraAR_/.test(clave)) return {uso:'Captura, consulta y exportación AR',f:[lineaDe('modules/formController.js',clave),'extraARFormP','extraARConsulta']};
  if(/^LEI_/.test(clave)){
    const camel='lei'+clave.slice(4).split('_').map(p=>p[0].toUpperCase()+p.slice(1).toLowerCase()).join('');
    return {uso:'Captura, cálculo LEI/MDA y consulta',f:[lineaDe('modules/reumaRecordatorios.js',clave),lineaDe('modules/formController.js',camel),'leiConsulta']};
  }
  if(/^Psoriasis_/.test(clave)){
    let f;
    if(clave.startsWith('Psoriasis_Sistemico')) f=['psoSistForm','psoSistConsulta','psoSistExport'];
    else if(clave.startsWith('Psoriasis_Topico')) f=['psoTopForm','psoTopConsulta','psoTopExport'];
    else f=['psoFotoForm','psoFotoConsulta','psoFotoExport'];
    f.push(lineaDe('modules/exportManager.js',clave));
    return {uso:'Captura, consulta y exportación de psoriasis',f};
  }
  if(/^(TB_|VHB_|VHC_|VIH_)/.test(clave)){
    const f=[lineaDe('modules/reumaCribado.js',clave),'cribadoFormP','cribadoFormS','cribadoConsulta','cribadoProyeccion'];
    if(/_Profilaxis$/.test(clave)) f.push('cribadoRecoger'); else f.push('cribadoRecogerBase');
    return {uso:'Captura, validación, consulta y proyección de cribado',f};
  }
  if(clave==='Cociente_PC_Unidad') return {uso:'Captura, validación y consulta de analítica',f:[lineaDe('modules/reumaAnalitica.js',clave),'analiticaLab','cocienteDef','cocienteVal']};
  if(clave==='Proteinuria_Metodo') return {uso:'Captura, validación y consulta de analítica',f:[lineaDe('modules/reumaAnalitica.js',clave),'analiticaLab','proteinuriaDef','proteinuriaVal']};
  if(clave==='FR_Sjogren') return {uso:'Lectura histórica de FR en Sjögren y exportación',f:['frHistorico','frActual','frExport']};
  return null;
}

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
const unidadesNoDocAntes=[], usosPendAntes=[];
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
 // REU-21-C · metadatos documentales demostrables
 if(unidad==='No documentada') unidadesNoDocAntes.push(k);
 if(consumidores.includes('por confirmar')) usosPendAntes.push(k);
 if(UNIDADES[k]){
  const fuentes=UNIDADES[k].f.map(cita);
  if(fuentes.every(Boolean)){
   row.unidad=UNIDADES[k].u;
   row.fuentesUnidad=[...new Set(fuentes)];
  }
 }
 if(PENDIENTES[k]){
  row.unidad='No documentada';
  row.pendiente={dato:PENDIENTES[k].dato,responsable:PENDIENTES[k].responsable,fuentes:PENDIENTES[k].f.map(cita).filter(Boolean)};
 }
 const uso=consumidores.includes('por confirmar')?usoDe(k):null;
 if(uso){
  const fuentes=uso.f.map(id=>id==null?null:id.includes(':')?id:cita(id));
  if(fuentes.every(Boolean)){
   row.consumidores=row.consumidores.replace(/ · uso específico por confirmar$/,'')+' · '+uso.uso+' (referencias documentales, sin QA por campo)';
   row.fuentesUso=[...new Set(fuentes)];
  }
 }
 cnt[tipo]=(cnt[tipo]||0)+1;
}
const usosPendDespues=datos.filter(r=>r.consumidores.includes('por confirmar')).map(r=>r.clave);
const unidadesNoDocDespues=datos.filter(r=>r.unidad==='No documentada').map(r=>r.clave);
const pendientesCentro=datos.filter(r=>r.pendiente).map(r=>r.clave);
console.error('REU-21-C residual:',JSON.stringify({
  totalClaves:datos.length,
  unidadesNoDocAntes:unidadesNoDocAntes.length,
  unidadesNoDocDespues:unidadesNoDocDespues.length,
  usosPendAntes:usosPendAntes.length,
  usosPendDespues:usosPendDespues.length,
  pendientesCentro,
  unidadesNoDocRestantes:unidadesNoDocDespues
}));
console.error(cnt,datos.filter(r=>r.unidad==='No documentada').length,datos.filter(r=>r.consumidores.includes('por confirmar')).length);
process.stdout.write(JSON.stringify(datos) + "\n");
