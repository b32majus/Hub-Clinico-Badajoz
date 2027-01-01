// D19. Datos adicionales en la línea marcada. El portapapeles no envía una orden.
import {paciente09,vigentes10} from './cohorte.js';
const flags=["Diabetes", "Síndrome metabólico", "Antecedentes cardiovasculares", "Insuficiencia cardíaca", "Infección grave o activa", "Infecciones recurrentes / de repetición", "Tuberculosis activa", "Enfermedad desmielinizante", "Antecedente oncológico reciente", "Paciente frágil / pluripatológico", "Candidiasis de repetición"];
const limpio=v=>String(v??'').replace(/[\r\n\u2028\u2029]+/g,' ').trim();
const opcionesSN=['SÍ','NO'];
export function datosFH(grid,fh,via,dx){
 const zona=document.createElement('div');zona.className='t2fh t2grid';grid.append(zona);
 const campos={};
 function campo(key,titulo,items){
  const box=document.createElement('label');box.className='t2campo';const label=document.createElement('span');label.textContent=titulo;
  const c=document.createElement(items?'select':'input');c.setAttribute('aria-label',titulo);c.autocomplete='off';c.maxLength=500;
  if(items){c.add(new Option('—',''));for(const op of items)c.add(new Option(op,op))}
  box.append(label,c);zona.append(box);campos[key]=c;return c;
 }
 campo('marca_comercial','Marca comercial solicitada');
 campo('via_otra_espec','Especificar vía');
 campo('justificacion','Justificación clínica');
 campo('analitica_recente','Analítica completa <3 meses',opcionesSN);
 campo('vacunacion','Vacunación completa o revisada',[...opcionesSN,'Pendiente']);
 if(dx==='pso'){
  campo('pso_sistemico','Tratamiento sistémico previo',opcionesSN);
  campo('pso_detalle','Detalle del tratamiento previo');campo('pso_motivo','Motivo de no uso');
  campo('imc','IMC');campo('tabaco','Tabaquismo',['Activo','Exfumador','No fumador']);campo('paquetes_ano','Paquetes/año');
 }else{
  campo('check_dox','Doxiciclina / clindamicina previa',['SÍ']);
  campo('check_rif','Rifampicina + clindamicina previa',['SÍ']);
  campo('check_otros_atb','Otros antibióticos previos',['SÍ']);campo('otros_atb_texto','Detalle de otros antibióticos');
  campo('check_ada','Adalimumab previo',['SÍ']);campo('ada_duracion','Duración de adalimumab');campo('ada_motivo','Motivo de fin');
  campo('check_bio_otros','Otros biológicos previos',['SÍ']);campo('bio_otros_texto','Detalle de otros biológicos');
 }
 const group=document.createElement('fieldset');group.className='t2flags';const legend=document.createElement('legend');legend.textContent='Condicionantes terapéuticos';group.append(legend);zona.append(group);
 const checks=[...flags,'Ninguno de los anteriores'].map(label=>{
  const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';l.append(c,' '+label);group.append(l);return c;
 });
 const none=checks.at(-1);
 for(const c of checks)c.onchange=()=>{if(c.checked)for(const other of checks)if(c!==other&&(c===none||other===none))other.checked=false};
 campo('otras_comorbilidades','Otros antecedentes o condicionantes');
 const sync=()=>{
  zona.hidden=!fh.value;
  const ver=(key,test)=>{if(campos[key])campos[key].parentElement.hidden=!test};
  ver('via_otra_espec',via.value==='Otra');ver('pso_detalle',campos.pso_sistemico?.value==='SÍ');ver('pso_motivo',campos.pso_sistemico?.value==='NO');
  ver('paquetes_ano',campos.tabaco?.value==='Activo');ver('otros_atb_texto',campos.check_otros_atb?.value);
  ver('ada_duracion',campos.check_ada?.value);ver('ada_motivo',campos.check_ada?.value);ver('bio_otros_texto',campos.check_bio_otros?.value);
 };
 for(const c of [via,fh,...Object.values(campos)]){c.dataset.d19sync='1';c.addEventListener('change',sync)}sync();
 return {reset(){for(const c of Object.values(campos))c.value='';for(const c of checks)c.checked=false;sync()},
 leer(){return {...Object.fromEntries(Object.entries(campos).filter(([,c])=>!c.parentElement.hidden).map(([k,c])=>[k,limpio(c.value)])),flags:flags.filter((_,i)=>checks[i].checked),none:none.checked}}};
}
function generar(d){
 const getVal=k=>limpio(d[k]),extText=k=>getVal(k)||null,extRadio=extText,extCheck=extText;
 const patologia=d.dx,patologiaNombre=patologia==='hs'?'Hidradenitis supurativa':'Psoriasis',cip=d.cip;
 const getSesProgramCode=()=>patologia==='hs'?'SES_HS':'SES_PSOR',pauta=d.pauta,induccion=d.induccion, getSelectedClinicalFlags=()=>d.flags;
 function pushField(fields, label, value) {
                    if (value !== null) fields.push('\u2022 ' + label + ': ' + value);
                }

                var patologiaFields = [];
                if (patologia === 'hs') {
                    pushField(patologiaFields, 'IHS4', extText('hs_ihs4'));
                    pushField(patologiaFields, 'Hurley', extRadio('hs_hurley'));
                    pushField(patologiaFields, 'Tiempo evoluci\u00f3n', extText('hs_evolucion'));
                    pushField(patologiaFields, 'Localizaci\u00f3n', extText('hs_localizacion'));
                    pushField(patologiaFields, 'Doxiciclina / Clindamicina previa', extCheck('check_dox'));
                    pushField(patologiaFields, 'Rifampicina + Clindamicina previa', extCheck('check_rif'));
                    pushField(patologiaFields, 'Otros ATB previos', extCheck('check_otros_atb'));
                    if (d.check_otros_atb) {
                        pushField(patologiaFields, 'Otros ATB \u2014 detalle', extText('otros_atb_texto'));
                    }
                    pushField(patologiaFields, 'Adalimumab previo', extCheck('check_ada'));
                    if (d.check_ada) {
                        pushField(patologiaFields, 'Adalimumab \u2014 duraci\u00f3n', extText('ada_duracion'));
                        pushField(patologiaFields, 'Adalimumab \u2014 motivo fin', extText('ada_motivo'));
                    }
                    pushField(patologiaFields, 'Otros biol\u00f3gicos previos', extCheck('check_bio_otros'));
                    if (d.check_bio_otros) {
                        pushField(patologiaFields, 'Otros biol\u00f3gicos \u2014 detalle', extText('bio_otros_texto'));
                    }
                }

                if (patologia === 'pso') {
                    pushField(patologiaFields, 'PASI', extText('pso_pasi'));
                    pushField(patologiaFields, 'BSA', extText('pso_bsa'));
                    pushField(patologiaFields, 'DLQI', extText('pso_dlqi'));
                    pushField(patologiaFields, 'PGA', extText('pso_pga'));
                    var sistemico = extRadio('pso_sistemico');
                    pushField(patologiaFields, 'Tratamiento sist\u00e9mico previo', sistemico);
                    if (sistemico === 'S\u00cd') {
                        // One explicit composite detail; never split into drug/duration/reason.
                        pushField(patologiaFields, 'Tratamiento sist\u00e9mico previo \u2014 detalle', extText('pso_detalle'));
                    }
                    if (sistemico === 'NO') {
                        pushField(patologiaFields, 'Motivo no tratamiento sist\u00e9mico', extText('pso_motivo'));
                    }
                }

                var preInicioFields = [];
                pushField(preInicioFields, 'Anal\u00edtica completa <3 meses', extRadio('analitica_recente'));
                pushField(preInicioFields, 'Vacunaci\u00f3n completa/revisada antes del inicio', extRadio('vacunacion'));

                var comorbilidadesFields = [];
                var tabacoValor = extRadio('tabaco');
                pushField(comorbilidadesFields, 'IMC', extText('imc'));
                pushField(comorbilidadesFields, 'Tabaquismo', tabacoValor);
                if (tabacoValor === 'Activo') {
                    pushField(comorbilidadesFields, 'Paquetes/a\u00f1o', extText('paquetes_ano'));
                }
                var selectedClinicalFlags = getSelectedClinicalFlags();
                var noneClinicalFlags = d.none;
                pushField(
                    comorbilidadesFields,
                    'Condicionantes terap\u00e9uticos',
                    selectedClinicalFlags.length ? selectedClinicalFlags.join('; ') : (noneClinicalFlags ? 'Ninguno de los anteriores' : null)
                );
                pushField(comorbilidadesFields, 'Otros antecedentes o condicionantes', extText('otras_comorbilidades'));

                var secciones = [];
                if (patologiaFields.length) {
                    secciones.push('DATOS CL\u00cdNICOS \u2014 ' + patologiaNombre.toUpperCase() + '\n' + patologiaFields.join('\n'));
                }
                if (preInicioFields.length) {
                    secciones.push('VERIFICACI\u00d3N PREVIA AL INICIO\n' + preInicioFields.join('\n'));
                }
                if (comorbilidadesFields.length) {
                    secciones.push('CONDICIONANTES CL\u00cdNICOS RELEVANTES\n' + comorbilidadesFields.join('\n'));
                }
            var sesPrograms = {
                'SES_HS': 'HIDRADENITIS SUPURATIVA',
                'SES_PSOR': 'PSORIASIS',
                'SES_DA': 'DERMATITIS ATOPICA',
                'SES_VITI': 'VITILIGO',
                'SES_AA': 'ALOPECIA AREATA'
            };
            var sesCode = getSesProgramCode(patologia);
            var viaSolicitada = getVal('via_solicitada');
            var viaExportada = viaSolicitada === 'Otra' ? 'Otra — ' + getVal('via_otra_espec').trim() : viaSolicitada;
                var texto = 'SOLICITUD DERMATOLOGÍA → FARMACIA - ' + patologiaNombre.toUpperCase() + '\n' +
                    '═══════════════════════════════════════════════════════\n' +
                    '• CIP: ' + cip + '\n' +
                    '• Marca comercial solicitada: ' + getVal('marca_comercial').trim() + '\n' +
                    '• Dosis solicitada: ' + getVal('dosis_solicitada').trim() + '\n' +
                    '• Vía solicitada: ' + viaExportada + '\n' +
                    '• Pauta: ' + pauta + '\n' +
                    '• Inducción solicitada: ' + induccion + '\n' +
                    '• Justificación clínica: ' + getVal('justificacion').trim() + '\n' +
                    'PROGRAMA SES\n' +
                    '• Código: ' + sesCode + '\n' +
                    '• Denominación: ' + sesPrograms[sesCode];
                // Extension ownership is defined by marker + terminator; only
                // sections with at least one explicit field are serialized.
                // Patient name/apellidos are never exported (CIP-only identity).
                if (secciones.length) {
                    texto += '\n' + 'EXTENSIÓN CLÍNICA DERMATOLOGÍA V1\n' +
                        secciones.join('\n') + '\n' +
                        'FIN EXTENSIÓN CLÍNICA DERMATOLOGÍA V1';
                }

            
 return texto;
}
const registro=new WeakMap();
const pauta=t=>t.pautaOtro||window.FarmaciaPautasCatalog.getPautaOptions().find(p=>p.value===t.pauta)?.label||t.pauta||'';
export function montarRx(box,c,mem,guardar,activo=null){
 const persona=paciente09(c.patient),fecha=()=>document.getElementById('visitDate').value;
 const hist=c.visit==='seguimiento'&&persona?.dx.toLowerCase()===c.pathology&&fecha()?persona.visits.findLast(v=>v.date<fecha()):null;
 const families={'Sistémicos convencionales':'Sistemicos','Biológicos':'Biologicos','Tópicos':'Topicos','Fototerapia':'Fototerapia','Antibióticos':'Antibioticos'};
 const vigentes=vigentes10(hist).map((t,i)=>({farmaco:t.drug,familia:families[t.family]||'Otros',episodioId:hist.date+'-'+i,pauta:t.pauta||'',efectiva:t.started}));
 if(activo && !hist)vigentes.push(activo);
 const identidad=[activo?.episodioId,c.patient,c.pathology,c.visit,c.activeVisitId||'',hist?.date].join('|');
 if(registro.get(box)?.id===identidad)return;
 const borrador=Array.isArray(mem)?mem:[];
 const editor=window.DermaTarjetas.montar(box,{primera:c.visit==='primera',hoja:c.pathology,fecha,vigentes,borrador});
 registro.set(box,{id:identidad,editor});
 box.onchange=null;
 if(box._rx)box.removeEventListener('r17edicion',box._rx);
 box._rx=()=>{if(box.isConnected)guardar(editor.borrador())};
 box.addEventListener('r17edicion',box._rx);
}
export function lineasRx(box){return registro.get(box)?.editor.leer().lineas||[]}
export function textoRx(box){
 return lineasRx(box).map(t=>[t.decision,t.farmaco,t.dosis,t.via,pauta(t),t.induccion&&'Inducción '+t.induccion,t.efectiva,t.cantidad,t.unidad,t.motivo,t.detalle,t.efectos&&'Efectos adversos '+t.efectos,t.adherencia,t.fh&&'FH '+t.fh].filter(Boolean).join(' · ')).join('\n');
}
export function copiarFH(box,c,clinica){
 const estado=document.getElementById('estadoFH11');
 const aviso=t=>{estado.textContent=t;estado.hidden=false;estado.scrollIntoView({block:'nearest'})};
 try{
  const selected=lineasRx(box).filter(t=>t.fh);
  if(!selected.length)throw Error('Marca Inicio o Switch en la prescripción, o Discontinuación en el tratamiento que retiras.');
  const nombre=document.getElementById('patientName').value.trim();
  if(!nombre)throw Error('Completa el nombre del paciente en la cabecera. Solo se usa para la comprobación local.');
  const bloques=selected.map(t=>{
   if(t.fh==='Discontinuación')return ['NOTIFICACIÓN DE DISCONTINUACIÓN · DERMATOLOGÍA','CIP: '+c.patient,'Medicamento: '+limpio(t.farmaco),t.motivo&&'Motivo: '+limpio(t.motivo),t.efectiva&&'Fecha efectiva: '+t.efectiva].filter(Boolean).join('\n');
   const d={...clinica,...t.solicitud,cip:c.patient,dx:c.pathology,dosis_solicitada:limpio(t.dosis),via_solicitada:t.via,pauta:limpio(pauta(t)),induccion:t.induccion.toUpperCase()};
   const falta=Object.entries({marca_comercial:'marca comercial',dosis_solicitada:'dosis',via_solicitada:'vía',pauta:'pauta',induccion:'inducción',justificacion:'justificación',analitica_recente:'analítica',vacunacion:'vacunación'}).filter(([k])=>!d[k]).map(([,v])=>v);
   if(d.via_solicitada==='Otra'&&!d.via_otra_espec)falta.push('detalle de la vía');
   if(!d.flags.length&&!d.none)falta.push('condicionantes');
   if(falta.length)throw Error(t.farmaco+' · Completa '+falta.join(', ')+'.');
   return generar(d);
  });
  const txt=bloques.join('\n\n');
  const ok=()=>aviso('Copiado al portapapeles · '+bloques.length+' '+(bloques.length===1?'documento':'documentos')+' · Sin envío a Farmacia.');
  const manual=()=>{
    const area=document.createElement('textarea');area.value=txt;area.style.cssText='position:fixed;left:-6000px;top:0';document.body.append(area);
    let exito=false;try{area.focus();area.select();exito=document.execCommand('copy')}finally{area.remove();document.getElementById('reviewFH').focus({preventScroll:true})}
    if(exito)ok();else aviso('No se pudo copiar. Revisa el permiso del portapapeles.');
  };
  if(navigator.clipboard?.writeText)navigator.clipboard.writeText(txt).then(ok,manual);else manual();
 }catch(e){aviso('Sin copiar · '+e.message)}
}

