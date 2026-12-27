const moduloEnf = 0;

const $=s=>document.getElementById(s), Q=globalThis.NexusCuestionarios, pros={"RAPID3": [["evaDolor", "evaGlobal"], "<div class=\"nx-campo\">\n                                    <label for=\"evaDolor\" class=\"nx-campo__etiqueta\">EVA Dolor (0-10)</label>\n                                    <input type=\"number\" id=\"evaDolor\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"evaGlobal\" class=\"nx-campo__etiqueta\">EVA Global del Paciente (0-10)</label>\n                                    <input type=\"number\" id=\"evaGlobal\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div>"], "BASDAI": [["basdaiP1", "basdaiP2", "basdaiP3", "basdaiP4", "basdaiP5", "basdaiP6"], "<div class=\"nx-campo\">\n                                    <label for=\"basdaiP1\" class=\"nx-campo__etiqueta\">P1: Fatiga (0-10)</label>\n                                    <input type=\"number\" id=\"basdaiP1\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basdaiP2\" class=\"nx-campo__etiqueta\">P2: Dolor Axial (0-10)</label>\n                                    <input type=\"number\" id=\"basdaiP2\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basdaiP3\" class=\"nx-campo__etiqueta\">P3: Dolor Articular Periférico (0-10)</label>\n                                    <input type=\"number\" id=\"basdaiP3\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basdaiP4\" class=\"nx-campo__etiqueta\">P4: Dolor Entesítico (0-10)</label>\n                                    <input type=\"number\" id=\"basdaiP4\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basdaiP5\" class=\"nx-campo__etiqueta\">P5: Rigidez Matutina - Nivel (0-10)</label>\n                                    <input type=\"number\" id=\"basdaiP5\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basdaiP6\" class=\"nx-campo__etiqueta\">P6: Rigidez Matutina - Duración (horas)</label>\n                                    <input type=\"number\" id=\"basdaiP6\" min=\"0\" step=\"0.1\" class=\"nx-campo__control\" max=\"24\">\n                                </div>"], "BASFI": [["basfiP1", "basfiP2", "basfiP3", "basfiP4", "basfiP5", "basfiP6", "basfiP7", "basfiP8", "basfiP9", "basfiP10"], "<div class=\"nx-campo\">\n                                    <label for=\"basfiP1\" class=\"nx-campo__etiqueta\">1. Ponerse los calcetines (o medias) sin la ayuda de otros medios externos.</label>\n                                    <input type=\"number\" id=\"basfiP1\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basfiP2\" class=\"nx-campo__etiqueta\">2. Recoger un bolígrafo del suelo sin ayuda inclinándose hacia adelante (doblando la cintura).</label>\n                                    <input type=\"number\" id=\"basfiP2\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basfiP3\" class=\"nx-campo__etiqueta\">3. Coger de una estantería un objeto situado por encima de su cabeza sin ayuda.</label>\n                                    <input type=\"number\" id=\"basfiP3\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basfiP4\" class=\"nx-campo__etiqueta\">4. Levantarse de una silla sin apoyar las manos ni utilizar ninguna otra ayuda.</label>\n                                    <input type=\"number\" id=\"basfiP4\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basfiP5\" class=\"nx-campo__etiqueta\">5. Estar acostado sobre la espalda y levantarse del suelo sin ayuda.</label>\n                                    <input type=\"number\" id=\"basfiP5\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basfiP6\" class=\"nx-campo__etiqueta\">6. Estar a pie firme sin apoyarse en nada durante 10 minutos y no tener molestias.</label>\n                                    <input type=\"number\" id=\"basfiP6\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basfiP7\" class=\"nx-campo__etiqueta\">7. Subir 12 ó 15 escalones sin agarrarse al pasamanos ni usar bastón o muletas (poniendo un pie en cada escalón).</label>\n                                    <input type=\"number\" id=\"basfiP7\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basfiP8\" class=\"nx-campo__etiqueta\">8. Mirarse un hombro girando sólo el cuello (sin girar el cuerpo).</label>\n                                    <input type=\"number\" id=\"basfiP8\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basfiP9\" class=\"nx-campo__etiqueta\">9. Realizar actividades que supongan un esfuerzo físico como ejercicios de rehabilitación, trabajos de jardinería o deportes.</label>\n                                    <input type=\"number\" id=\"basfiP9\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basfiP10\" class=\"nx-campo__etiqueta\">10. Realizar actividades que requieran dedicación plena durante todo el día (en casa o en el trabajo).</label>\n                                    <input type=\"number\" id=\"basfiP10\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div>"], "ESSPRI": [["esspriSequedad", "esspriFatiga", "esspriDolor"], "<div class=\"nx-campo\">\n                            <label for=\"esspriSequedad\" class=\"nx-campo__etiqueta\"> ESSPRI — Sequedad (0-10):</label>\n                            <input type=\"number\" id=\"esspriSequedad\" step=\"0.1\" min=\"0\" max=\"10\" placeholder=\"Sequedad\" class=\"nx-campo__control\">\n                        </div><div class=\"nx-campo\">\n                            <label for=\"esspriFatiga\" class=\"nx-campo__etiqueta\"> ESSPRI — Fatiga (0-10):</label>\n                            <input type=\"number\" id=\"esspriFatiga\" step=\"0.1\" min=\"0\" max=\"10\" placeholder=\"Fatiga\" class=\"nx-campo__control\">\n                        </div><div class=\"nx-campo\">\n                            <label for=\"esspriDolor\" class=\"nx-campo__etiqueta\"> ESSPRI — Dolor (0-10):</label>\n                            <input type=\"number\" id=\"esspriDolor\" step=\"0.1\" min=\"0\" max=\"10\" placeholder=\"Dolor\" class=\"nx-campo__control\">\n                        </div>"], "EVA LES": [["evaDolorLes", "evaFatigaLes", "evaGlobalLes"], "<div class=\"nx-campo\">\n                            <label for=\"evaDolorLes\" class=\"nx-campo__etiqueta\"> EVA Dolor (0-10):</label>\n                            <input type=\"number\" id=\"evaDolorLes\" step=\"0.1\" min=\"0\" max=\"10\" placeholder=\"Dolor\" class=\"nx-campo__control\">\n                        </div><div class=\"nx-campo\">\n                            <label for=\"evaFatigaLes\" class=\"nx-campo__etiqueta\"> EVA Fatiga (0-10):</label>\n                            <input type=\"number\" id=\"evaFatigaLes\" step=\"0.1\" min=\"0\" max=\"10\" placeholder=\"Fatiga\" class=\"nx-campo__control\">\n                        </div><div class=\"nx-campo\">\n                            <label for=\"evaGlobalLes\" class=\"nx-campo__etiqueta\"> EVA Global (0-10):</label>\n                            <input type=\"number\" id=\"evaGlobalLes\" step=\"0.1\" min=\"0\" max=\"10\" placeholder=\"Valoración global\" class=\"nx-campo__control\">\n                        </div>"], "EVA": [["evaDolor", "evaGlobal"], "<div class=\"nx-campo\">\n                                    <label for=\"evaDolor\" class=\"nx-campo__etiqueta\">EVA Dolor (0-10)</label>\n                                    <input type=\"number\" id=\"evaDolor\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"evaGlobal\" class=\"nx-campo__etiqueta\">EVA Global del Paciente (0-10)</label>\n                                    <input type=\"number\" id=\"evaGlobal\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div>"]}, motives=[["A01", "Preconsulta y PROs"], ["A02", "Seguimiento enfermero"], ["A03", "Estudio previo y vigilancia"], ["A04", "Pruebas, lecturas y procedimientos"], ["A05", "Preparación del inicio"], ["A06", "Educación, técnica y refuerzo"], ["A07", "Administración y Hospital de Día"], ["A08", "Control tras inicio o cambio"], ["A09", "Renovación y acceso a medicación"], ["A10", "Demanda no programada"], ["A11", "Incidencia clínica o de seguridad"], ["A12", "Coordinación y gestión indirecta"], ["A13", "Acogida breve opcional"], ["A14", "Situaciones específicas"]];
const icon=(k)=>'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+({
 user:'M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 7v5l3 2',
 list:'M8 5H5v16h14V5h-3 M9 3h6v4H9z M9 12h6 M9 16h6',
 add:'M5 12h14M12 5v14',down:'M5 9l7 7 7-7',pulse:'M2 12h6l3-9 4 18 3-9h4',
 book:'M12 6C8 3 6 4 2 4v15c4-1 6-1 10 2 4-3 6-3 10-2V4c-4-1-6-1-10 2v15',
 file:'M5 2h10l4 4v16H5z M14 2v5h5 M9 12h6 M9 16h4',ok:'M4 12l5 5L20 6',
 arrow:'M4 12h16 M14 6l6 6-6 6',talk:'M4 4h16v13H9l-5 4z M8 9h8 M8 13h5',folder:'M3 5h7l2 3h9v12H3z'
})[k]+'"/></svg>';
const patients=[
['AR · Preconsulta','Badajoz','D-014','ar','1984-05-22','Mujer','2026-03-16','Tratamiento A · registrado por Reuma','09:50','Reuma solicita RAPID3 y constantes antes de la revisión de las 10:00.','A01',['pro','vital'],'Presencial','Reuma','RAPID3'],
['APs · Inicio y técnica','Badajoz','SOL-025','aps','1972-09-11','Hombre','','Inicio pendiente de confirmar','11:20','FH confirma la dispensación. Se ha solicitado educación y entrenamiento con dispositivo de práctica.','A05',['edu','tec','start'],'Presencial','Reuma','RAPID3'],
['EspAax · Vigilancia','Mérida','SOL-032','espa','1995-01-08','Mujer','','Sin inicio documentado','12:00','Estudio previo. Verificar por separado el resultado de IGRA y la cita de Preventiva.','A03',['igra','mp'],'Revisión documental','Enfermería','BASFI'],
['LES · Seguimiento','Mérida','REV-046','les','1981-12-01','Mujer','2026-02-14','Tratamiento B · registrado por Reuma','13:25','Revisión acordada de la evolución y del uso del tratamiento según el plan de Reuma.','A02',['evo','uso'],'Teléfono','Enfermería','EVA LES'],
['Sjögren · Demanda','Cáceres','DEM-058','sjogren','1978-04-04','Mujer','','No consta en la lectura de ejemplo','14:10','Devolver una llamada sobre sequedad. Si no hay respuesta, registrar solo el intento y la siguiente gestión.','A10',['call'],'Teléfono','Paciente','ESSPRI']];
const names={pro:'Cuestionarios y escalas',vital:'Constantes',evo:'Evolución',uso:'Uso y tolerancia',edu:'Educación',tec:'Técnica',start:'Inicio real',igra:'IGRA',mp:'Preventiva',call:'Demanda',coord:'Coordinación',inc:'Incidencia',diff:'Discrepancia con Reuma'};
const codes={pro:'I04',vital:'I06',evo:'I11',uso:'I14',edu:'I43',tec:'I45 · I46 · I48',start:'I41',igra:'I25',mp:'I27',call:'I60 · I61',coord:'I69',inc:'I67',diff:'I13'}
const glyph={pro:'list',vital:'pulse',evo:'pulse',uso:'list',edu:'book',tec:'user',start:'clock',igra:'folder',mp:'folder',call:'talk',coord:'talk',inc:'pulse',diff:'talk'}
const example={vital:{pas:'124',pad:'76',fc:'72'},evo:{cambio:'Similar',areas:['Fatiga','Función'],impacto:'A veces'},uso:{uso:'En uso',omisiones:'No',tol:'Sin problemas referidos'},edu:{dest:'Paciente',temas:['Manejo del tratamiento','Cuándo consultar'],comprende:'Explica sin ayuda'},tec:{sesion:'Inicial',persona:'Paciente',demo:'Sí',practica:'Sí',auto:'Con ayuda',dificultad:['Manipulación'],refuerzo:'Sí'},start:{estado:'Sin confirmar'},igra:{fase:'Sin resultado localizado'},mp:{cita:'Reclamada'},call:{resultado:'No responde'},coord:{equipo:'Farmacia',asunto:'Cita',estado:'Enviada'},inc:{tipo:'Problema de uso',hecho:'Comunicado al equipo',formal:'No consta'},diff:{campo:'Tratamiento',contrast:'Pendiente de aclaración'}};
const channels=['Presencial','Teléfono','Videollamada','Mensajería autorizada','Revisión documental'];
const routeTypes=['Resuelto','Seguimiento','Valoración médica','Ambos'];
const why=['Dato pendiente','Rechazo','Falta de recurso','Ausencia','No procede','Cambio de plan'];
const types=['Realizada','Parcial','No realizada'];
const escapeText=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),e=escapeText;
let id=0,p,s,dirty=false,collapsed=false,folded=new Set(),showCheck=false,visible='',preview='',pd='';
const act=(cmd,label,style='discreto')=>'<button class="nx-boton nx-boton--'+style+' nx-boton--pequeno" data-do="'+cmd+'">'+label+'</button>';
const option=(v,label,sel)=>'<option value="'+e(v)+'" '+(sel===v?'selected':'')+'>'+e(label)+'</option>';
const isPro=k=>k==='pro'||k.startsWith('pro_')
const keyName=k=>isPro(k)?s.bloques[k].data.instrument:names[k]
function fresh(k){return {status:'Realizada',data:isPro(k)?{instrument:k==='pro'?p[14]:k.slice(4)}:{},close:{}}}
function init(n){window.registroClave=parent.clave();
 id=n;p=patients[id];s={motivo:p[10],canal:p[12],origen:p[13],agenda:n===4?'Sobrevenido':n===2?'Sin agenda':'Programado',fecha:'2026-12-27',hora:p[8],bloques:Object.fromEntries(p[11].map(k=>[k,fresh(k)])),identidad:'',minutos:''}
 dirty=collapsed=showCheck=false;folded.clear();$('case').value=id;$('notice').textContent='';$('cab').hidden=false;$('compact').hidden=true;$('fold').textContent='Contraer datos';$('fold').setAttribute('aria-expanded','true')
 const vals={idPaciente:'DEMO-'+p[2].split('-')[1],nombrePaciente:'Paciente de prueba '+(id+1),fechaVisita:s.fecha,sexoPaciente:p[5],fechaNacimiento:p[4],fechaInicioTratamiento:p[6],tratamientoActual:p[7],diagnosticoPrimario:p[3],diagnosticoSecundario:'No consta en el ejemplo'}
 Object.entries(vals).forEach(([k,v])=>$(k).value=v)
 $('fechaVisita').dataset.key='fecha';$('fechaVisita').required=true
 $('dx').textContent=p[0].split(' · ')[0];$('brief').innerHTML='<b>'+p[1]+' · '+p[2]+'</b><br>'+p[9]
 $('compact').innerHTML='<b>'+vals.idPaciente+' · '+vals.nombrePaciente+'</b> · '+$('diagnosticoPrimario').selectedOptions[0].text
 $('order').innerHTML='<span>Contexto de Reuma · Solo lectura</span><button class="link" data-do="toggle:diff">Revisar discrepancia</button>'
 render();window.scrollTo(0,0)
}
const keyset=()=>Object.keys(s.bloques)
function get(path){return path.split('.').reduce((x,k)=>x?.[k],s)}
function set(path,v){let a=path.split('.'),last=a.pop(),x=a.reduce((o,k)=>o[k],s);x[last]=v}
const path=(k,v)=>'bloques.'+k+'.data.'+v;
const chip=(a,l,on)=>'<button type="button" class="pv-chip" data-do="'+a+'" aria-pressed="'+!!on+'"><span class="pv-chip__mark" aria-hidden="true"></span>'+e(l)+'</button>'
function group(key,label,ls,m=false){
 let v=get(key);return '<div class="question" role="group" aria-label="'+e(label)+'"><div class="label">'+label+(m?' <small>Varias opciones</small>':'')+'</div><div class="pv-chips">'+ls.map((x,i)=>chip((m?'multi:':'pick:')+key+':'+x,x,m?(v||[]).includes(x):v===x)).join('')+'</div></div>'
}
function sel(key,l,ls,empty='Seleccionar…'){
 let v=get(key);return '<label class="nx-campo"><span class="nx-campo__etiqueta">'+l+'</span><select data-key="'+key+'" class="nx-campo__control">'+(empty?option('',empty,v):'')+ls.map(x=>typeof x==='string'?option(x,x,v):option(...x,v)).join('')+'</select></label>'
}
const input=(key,l,type='number',attrs='')=>'<label class="nx-campo"><span class="nx-campo__etiqueta">'+l+'</span><input type="'+type+'" class="nx-campo__control" data-key="'+key+'" value="'+e(get(key))+'" '+attrs+'></label>';
const strip=(t,w='')=>'<p class="hint '+w+'">'+t+'</p>'
function acc(k,l,body,sub=''){
 const active=!folded.has(k)
 return '<section class="collapsible-section" id="section-'+k+'"><button class="collapsible-header '+(active?'active':'')+'" data-do="fold:'+k+'" aria-expanded="'+active+'" aria-controls="panel-'+k+'"><span class="header-icon-text">'+icon(glyph[k]||'list')+e(l)+'</span><span class="row"><span class="state" id="state-'+k+'">'+e(sub)+'</span><span class="arrow">'+icon('down')+'</span></span></button><div class="collapsible-content" id="panel-'+k+'" '+(active?'':'hidden')+'>'+body+'</div></section>'
}
function context(){return '<section id="section-contacto" class="pane"><div class="row spread"><h2 class="seccion-titulo">Contacto de Enfermería</h2><span class="muted" id="class"></span></div><div class="grid contact">'+sel('motivo','Motivo principal',motives,'')+sel('canal','Canal',channels,'')+sel('origen','Origen',['Reuma','Enfermería','Paciente','Cuidador','Farmacia','AP','Hospital de Día','Otro servicio'],'')+input('hora','Hora','time')+'</div><div class="row spread smallgap">'+group('agenda','Agenda',['Programado','Sobrevenido','Sin agenda'])+'<div>'+group('identidad','Identidad de la ficha',['Comprobada','Dudosa','Sin comprobar'])+'</div></div><details><summary>Duración y referencia del contacto</summary><div class="grid">'+input('minutos','Minutos efectivos · opcional','number','min="1" step="1"')+'<p class="muted">'+p[1]+' · Enfermera DEMO 01<br>Origen de ejemplo · '+p[2]+'</p></div></details></section>'+
 '<section class="pane" id="section-acciones"><div class="row spread"><h2 class="seccion-titulo">Intervenciones</h2><span class="muted">Selecciona una o varias</span></div><div class="pv-chips">'+Object.keys(names).map(k=>chip('toggle:'+k,names[k],s.bloques[k])).join('')+'</div><div class="muted mt">La propuesta inicial procede del caso de ejemplo. Añade o quita bloques sin repetir la cabecera.</div>'+addChoices()+'</section>'}

const instruments=()=>({ar:['RAPID3','EVA'],aps:['RAPID3','EVA'],espa:['BASFI','BASDAI','EVA'],sjogren:['ESSPRI','EVA'],les:['EVA LES']})[p[3]]
const added=()=>keyset().filter(k=>k.startsWith('pro_')).map(k=>s.bloques[k].data.instrument)
function addChoices(){
 if(!['espa','sjogren'].includes(p[3])||!s.bloques.pro)return ''
 const free=instruments().filter(x=>x!==s.bloques.pro.data.instrument&&!added().includes(x))
 return free.length?'<div class="row mt"><span class="muted">Añadir a este contacto</span>'+free.map(i=>act('more:'+i,icon('add')+i,'secundario')).join('')+'</div>':''
}
function proBody(k,d){
 const ins=d.instrument;
 return '<div class="grid">'+sel(path(k,'instrument'),'Medición solicitada',k==='pro'?instruments().filter(i=>!added().includes(i)):[ins],'')+sel(path(k,'apoyo'),'Responde el paciente',['Sin ayuda','Con ayuda de lectura','Transcripción del papel'])+input(path(k,'momento'),'Hora de respuesta','time')+'</div><div class="row spread mt"><b>'+ins+'</b>'+act(k==='pro'?'profill':'secondfill:'+k,'Usar respuestas ficticias','secundario')+'</div>'+
 (ins==='RAPID3'?'<div class="muted mt" data-mdhaq-leyenda></div><div class="mdhaq-questions" data-mdhaq-reuma></div>':'')+'<div class="grid profields">'+pros[ins][1]+'</div><div id="'+(k==='pro'?'score':'score'+k)+'" class="info-note"  aria-live="polite"></div><small>Las preguntas se conservan individualmente. Un campo vacío queda sin respuesta.</small>'
}
function score(d){
 let i=d.instrument,ids=[...pros[i][0]],total='',n,desc=''
 if(i==='RAPID3')ids.unshift(...Q.mdhaq.ids)
 n=ids.filter(k=>d[k]!==undefined&&d[k]!=='').length
 if(n===ids.length){
  if(i==='RAPID3'){
    let raw=Q.mdhaq.fnRaw(Q.mdhaq.items.map(o=>({item:o.item,score:d['mdhaq'+o.item.toUpperCase()]})))
    let z=calcularRAPID3({...d,fnRaw:raw});total=z.total
    if(total!=='')desc=' · Función '+z.funcion+' · Dolor '+z.dolor+' · Global '+z.global
  }else if(!i.startsWith('EVA'))total=({BASDAI:calcularBASDAI,BASFI:calcularBASFI,ESSPRI:calcularESSPRI})[i](d)
 }
 let ok=n===ids.length&&(i.startsWith('EVA')||total!=='')
 return {completo:ok,resultado:total||null,texto:i+' · '+n+'/'+ids.length+' respuestas'+(ok?(total!==''?' · '+total.replace('.',',')+(i==='RAPID3'?' / 30':' / 10')+desc:'. '+ids.map(k=>k.replace('eva','').replace('Les','')+' '+d[k]).join(' · ')):' · Sin total')}
}
function body(k,b){
 const d=b.data,g=(n,l,ls,m=false)=>group(path(k,n),l,ls,m),yn=['Sí','No']
 let html=''
 if(b.status!=='Realizada')html+=sel('bloques.'+k+'.reason','Motivo',why)
 if(b.status==='No realizada')return html
 if(isPro(k))html+=proBody(k,d)
 if(k==='vital')html+='<div class="grid">'+[['pas','PA sistólica · mmHg'],['pad','PA diastólica · mmHg'],['fc','FC · lpm'],['peso','Peso · kg'],['talla','Talla · cm'],['temperatura','Temperatura · °C']].map(([n,l])=>input(path(k,n),l,'number','min="0.1" step="0.1"')).join('')+'</div><small>Introduce únicamente las magnitudes tomadas. Se vinculan a la hora del contacto.</small>'
 if(k==='evo')html+=g('cambio','Evolución referida',['Mejor','Similar','Peor','Síntoma nuevo','No sabe'])+g('areas','Aspectos revisados',['Dolor','Fatiga','Rigidez','Función','Piel','Sequedad','Sueño','Trabajo'],true)+g('impacto','Limitación en el día a día',['No refiere','A veces','Frecuente','Sin valorar'])
 if(k==='uso')html+=g('uso','Uso referido',['En uso','No iniciado','Interrumpido','No sabe'])+g('omisiones','Omisiones referidas',['Sí','No','No sabe','Sin explorar'])+(d.omisiones==='Sí'?g('barrera','Dificultad',['Olvido','Acceso','Técnica','Tolerancia','Dudas','Desconocida'],true):'')+g('tol','Tolerancia',['Sin problemas referidos','Molestias','Posible incidencia','Sin explorar'])
 if(k==='edu')html+=g('dest','Destinatario',['Paciente','Cuidador autorizado','Ambos'])+g('temas','Contenidos trabajados',['Enfermedad','Manejo del tratamiento','Conservación','Cuándo consultar','Autocuidados','Actividad física','Apoyo emocional','Salud oral y ocular'],true)+g('comprende','Comprensión',['Explica sin ayuda','Parcial','Precisa apoyo','Sin comprobar'])
 if(k==='tec')html+=g('sesion','Intervención',['Inicial','Refuerzo','Reevaluación'])+g('persona','Quién aprende',['Paciente','Cuidador autorizado'])+'<div class="grid">'+g('demo','Demostración realizada',yn)+g('practica','Práctica observada',['Sí','No','No valorable'])+'</div>'+(d.practica==='Sí'?g('auto','Autonomía observada',['Autónomo','Con ayuda','No lo consigue','Sin valorar'])+(['Con ayuda','No lo consigue'].includes(d.auto)?g('dificultad','Dificultad observada',['Manipulación','Temor','Comprensión','Limitación funcional','Visión','Secuencia'],true):''):'')+g('refuerzo','¿Necesita refuerzo?',['Sí','No','Por valorar'])+'<small>Dispositivo de práctica. La primera administración se verifica aparte.</small>'
 if(k==='start')html+=g('estado','Primera administración',['Sin confirmar','Referida por paciente','Documentada','No iniciada según fuente','Discrepancia'])+(['Referida por paciente','Documentada'].includes(d.estado)?'<div class="grid">'+input(path(k,'fechaInicio'),'Fecha efectiva conocida','date')+(d.estado==='Documentada'?sel(path(k,'prueba'),'Documento ficticio',['HD · Acto 035','AP · Informe 026','Reuma · Acto 017']):'')+'</div>':'')
 if(k==='igra')html+=g('fase','Disponibilidad de IGRA',['Sin extracción acreditada','Sin resultado localizado','Resultado disponible','Revisión confirmada'])+strip('Una analítica general no acredita el resultado de IGRA. La interpretación corresponde al profesional responsable.')
 if(k==='mp')html+=g('cita','Petición a Medicina Preventiva',['Cursada','Reclamada','Cita confirmada','Atención confirmada','Informe recibido'])+(d.cita==='Cita confirmada'?input(path(k,'dia'),'Fecha de cita','date'):'')
 if(k==='call')html+=g('resultado','Resultado del contacto',['Atendido','Recado','No responde','Canal fallido','Rechaza'])+(d.resultado==='Atendido'?g('tema','Motivo de la demanda',['Síntomas','Tratamiento','Técnica','Cita','Trámite'])+g('respuesta','Actuación',['Orientación','Derivación','Nueva cita','Pendiente de respuesta']):'')
 if(k==='coord')html+=g('equipo','Destinatario',['Reuma','Farmacia','AP','Preventiva','Hospital de Día','Admisión'])+g('asunto','Objeto',['Resultado','Cita','Tratamiento','Incidencia','Aclaración'])+g('estado','Comunicación',['Preparada','Enviada','Recibida','Respondida','Fallida'])
 if(k==='inc')html+=strip('En una urgencia se activa el circuito asistencial establecido sin esperar al registro.','warn')+g('tipo','Incidencia',['Cambio referido','Posible reacción','Problema de uso','Acceso'])+g('hecho','Qué se hizo',['Comunicado al equipo','Circuito urgente activado','Orientación','Pendiente'])+g('formal','Notificación formal',['No consta','Remitida','Confirmada','A valorar'])
 if(k==='diff')html+=g('campo','Dato que requiere contraste',['Diagnóstico','Tratamiento','Fecha de inicio','Otro antecedente'])+g('contrast','Comprobación',['Pendiente de aclaración','Comunicada a Reuma','Respuesta recibida'])+strip('El dato de origen se conserva sin cambios.')
 return html
}
function moduleUI(k){const b=s.bloques[k];return acc(k,isPro(k)?'Medición · '+keyName(k):names[k],'<div class="row spread mb">'+group('bloques.'+k+'.status','Realización',types)+act('toggle:'+k,'Retirar bloque')+'</div>'+body(k,b))}
function needs(k,b){
 if(b.status==='No realizada')return ['Dato pendiente','Ausencia','Falta de recurso'].includes(b.reason)
 const d=b.data;return b.status==='Parcial'&&b.reason==='Dato pendiente'||({tec:d.refuerzo==='Sí'||d.refuerzo==='Por valorar',igra:d.fase!=='Revisión confirmada',mp:d.cita!=='Informe recibido',start:['Sin confirmar','Discrepancia','Referida por paciente'].includes(d.estado),call:['Recado','No responde','Canal fallido'].includes(d.resultado)||d.respuesta==='Pendiente de respuesta',diff:d.contrast!=='Respuesta recibida',coord:d.estado!=='Respondida',inc:d.hecho==='Pendiente'||d.formal==='A valorar',uso:d.tol==='Posible incidencia'})[k]||false
}
function resultUI(k){
 let b=s.bloques[k],z=b.close,r=z.route,a='bloques.'+k+'.close.',med=r==='Valoración médica'||r==='Ambos',follow=r==='Seguimiento'||r==='Ambos'
 return '<div class="out" id="out-'+k+'"><div class="row spread"><strong>'+keyName(k)+'</strong>'+group(a+'route','Destino',routeTypes)+'</div>'+(needs(k,b)&&(!r||r==='Resuelto')?strip('Hay una gestión abierta. Indica quién la retoma.','warn'):'')+
 (med?sel(a+'ask','Qué debe valorar Reuma',['Resultado pendiente de revisión','Evolución de síntomas','Incidencia de seguridad','Discrepancia con el tratamiento','Aclarar indicación','Dificultad técnica','Revisar medición','Otro motivo clínico']):'')+
 (follow||med?'<div class="grid">'+sel(a+'action','Siguiente paso',['Contactar','Completar','Revisar resultado','Confirmar cita','Reclamar','Reforzar técnica','Verificar inicio','Confirmar respuesta de Reuma','Coordinar'])+sel(a+'owner','Responsable del seguimiento',['Enfermería de Reuma','Equipo de cobertura','Reumatología','Farmacia','AP','Preventiva','Hospital de Día'])+sel(a+'when','Cuándo',['Fecha concreta','Al recibir informe','Próxima consulta','Tras el contacto','Hoy','Pendiente de concretar'])+(z.when==='Fecha concreta'?input(a+'due','Fecha de la tarea','date','min="'+s.fecha+'"'):'')+'</div>':'')+'</div>'
}
function endings(){
return '<section id="section-cierre" class="pane"><div class="row spread"><h2 class="seccion-titulo">Resultado y continuidad</h2>'+act('bulk','Resolver lo que no deja pendientes','secundario')+'</div><small>“Ambos” mantiene el seguimiento de Enfermería y solicita valoración médica. La asignación es una propuesta hasta que el receptor la acepte.</small>'+keyset().map(resultUI).join('')+'<div id="errors" role="alert"></div></section><p class="muted">Maqueta ENF-03.1 · Al recargar se descartan los cambios. La copia de prueba no actualiza la historia ni los libros asistenciales.</p>'
}
function render(anchor){
 const pos=anchor?.getBoundingClientRect().top,cmd=anchor?.dataset.do,focus=anchor?.dataset.key
 $('form').innerHTML=context()+keyset().map(moduleUI).join('')+endings()
 if(s.bloques.call?.data.resultado==='No responde'&&!s.bloques.call.close.route){let bt=document.createElement('button');bt.id='atajo';bt.type='button';bt.className='nx-boton nx-boton--secundario';bt.textContent='Volver a contactar · Seguimiento';bt.onclick=()=>{Object.assign(s.bloques.call.close,{route:'Seguimiento',action:'Contactar'});dirty=true;render()};$('form').querySelector('section').prepend(bt)}

 for(const pk of keyset().filter(isPro)){let d=s.bloques[pk].data
 if(s.bloques[pk].status==='No realizada')continue
 // Antes de customSelect, del borrador y de los manejadores de Reuma.
document.querySelectorAll('[data-mdhaq-reuma]').forEach(function (node) {
    globalThis.NexusCuestionarios.mdhaq.pintar(node, '');
});
['evaDolor', 'evaGlobal'].forEach(function (id) {
    globalThis.NexusCuestionarios.eva.configurar(document.getElementById(id));
});

 for(const k of [...Q.mdhaq.ids,...pros[d.instrument][0]])if($(k)){$(k).dataset.key=path(pk,k);$(k).value=d[k]??''}
 }
 $('nav').innerHTML='<div class="nx-shell__seccion"><h2 class="nx-shell__titulo">En este contacto</h2><div class="nx-shell__lista">'+[['head','Datos del paciente','user'],['contacto','Contacto','clock'],['acciones','Intervenciones','add'],...keyset().map(k=>[k,keyName(k),glyph[k]||'list']),['cierre','Resultado y continuidad','ok']].map(([k,l,g])=>'<button class="nx-shell__enlace" data-do="go:'+k+'">'+icon(g)+e(l)+'</button>').join('')+'</div></div>'
 update()
 if(anchor){const el=cmd?[...document.querySelectorAll('[data-do]')].find(x=>x.dataset.do===cmd):document.querySelector('[data-key="'+focus+'"]');if(el){el.focus({preventScroll:true});window.scrollBy(0,el.getBoundingClientRect().top-pos)}}
 mark()
}

const some=x=>Array.isArray(x)?x.length>0:x!==undefined&&x!==null&&x!==''
function cls(){return ['No responde','Canal fallido','Recado'].includes(s.bloques.call?.data.resultado)?'Intento o recado':s.canal==='Revisión documental'?'Gestión indirecta':'Atención individual'}
function problem(k){
 const b=s.bloques[k],d=b.data
 if(b.status!=='Realizada'&&!b.reason)return 'Elige el motivo de la actuación parcial o no realizada.'
 if(b.status==='No realizada')return ''
 if(isPro(k)){
  if(!d.apoyo||!d.momento)return 'Indica la modalidad y la hora de respuesta.'
  let v=score(d);if(!v.completo&&b.status==='Realizada')return 'Completa el cuestionario o marca «Parcial» e indica el motivo.'
  if(v.completo&&b.status==='Parcial')return 'La medición está completa. Revisa el estado de realización.'
  if(![...Q.mdhaq.ids,...pros[d.instrument][0]].some(i=>some(d[i])))return 'Registra alguna respuesta o elige «No realizada».'
  return ''
 }
 if(k==='vital'){
  if(!Object.values(d).some(some))return 'Añade una medida o indica que no se realizó.'
  if(some(d.pas)!==some(d.pad)&&b.status!=='Parcial')return 'Revisa la pareja de presión arterial o marca «Parcial».'
  return ''
 }
 let required={evo:['cambio','areas','impacto'],uso:['uso','omisiones','tol',...(d.omisiones==='Sí'?['barrera']:[])],edu:['dest','temas','comprende'],tec:['sesion','persona','demo','practica','refuerzo',...(d.practica==='Sí'?['auto']:[]),...(['Con ayuda','No lo consigue'].includes(d.auto)?['dificultad']:[])],start:['estado',...(d.estado==='Documentada'?['fechaInicio','prueba']:[])],igra:['fase'],mp:['cita',...(d.cita==='Cita confirmada'?['dia']:[])],call:['resultado',...(d.resultado==='Atendido'?['tema','respuesta']:[])],coord:['equipo','asunto','estado'],inc:['tipo','hecho','formal'],diff:['campo','contrast']}[k]
 if(d.fechaInicio&&d.fechaInicio>s.fecha)return 'La fecha de inicio real es posterior al contacto.'
 if(required.some(r=>!some(d[r])))return 'Faltan respuestas en el bloque.'

 return ''
}
function issues(){
 let out=[],add=(k,t)=>out.push([k,t])
 if(!s.fecha||!s.hora)add('contacto','Comprueba la fecha y la hora del contacto.')
 if(s.identidad!=='Comprobada')add('contacto','Verifica la identidad del caso antes de preparar la salida.')
 if(s.bloques.call?.data.resultado==='No responde'&&s.canal!=='Teléfono')add('contacto','Comprueba el canal de la llamada.')
 if(!keyset().length)add('acciones','Selecciona al menos una intervención.')
 if(cls()!=='Atención individual'&&[...keyset().filter(isPro),'vital','evo','edu','tec','uso'].some(k=>s.bloques[k]&&s.bloques[k].status!=='No realizada'))add('acciones','Una gestión sin contacto no acredita atención al paciente. Retira los bloques presenciales o revisa el canal y el intento.')
 if(s.canal!=='Presencial'&&s.bloques.tec?.data.practica==='Sí'&&s.canal!=='Videollamada')add('tec','El canal elegido no acredita una práctica observada.')
 for(const el of document.querySelectorAll('input[data-key]'))if(!el.validity.valid)add(el.dataset.key.split('.')[1]||'contacto','Comprueba el valor de '+(el.closest('.nx-campo')?.querySelector('label,span')?.innerText||'este campo')+'.')
 keyset().forEach(k=>{
  const b=s.bloques[k],v=problem(k),z=b.close
  if(v)add(k,keyName(k)+' · '+v)
  if(!z.route)add('cierre',keyName(k)+' · Elige un resultado.')
  else if(z.route==='Resuelto'&&needs(k,b))add('cierre',keyName(k)+' · Asigna la gestión pendiente.')
  else if(z.route!=='Resuelto'){
   if(z.route!=='Seguimiento'&&!z.ask)add('cierre',keyName(k)+' · Concreta la solicitud a Reuma.')
   if(!z.action||!z.owner||!z.when||z.when==='Fecha concreta'&&!z.due)add('cierre',keyName(k)+' · Indica acción, responsable y fecha o hito.')
  }
 })
 return out
}
function update(){
 const errs=issues(),keys=keyset()
 for(let k of keys.filter(isPro)){let slot=$(k==='pro'?'score':'score'+k);if(slot)slot.textContent=score(s.bloques[k].data).texto}
 $('class').textContent=cls()
 for(let k of keys){let b=s.bloques[k],el=$('state-'+k);el.textContent=errs.some(r=>r[0]===k)?'Por completar':b.status;el.classList.toggle('ready',!errs.some(r=>r[0]===k))}
 $('barText').innerHTML='<b>'+e($('idPaciente').value)+'</b> · '+keys.length+' '+(keys.length===1?'bloque':'bloques')+'<br><small>'+(errs.length?'Borrador · '+errs.length+' comprobaciones pendientes':'Preparado para revisión')+'</small>'
 $('errors').innerHTML=showCheck&&errs.length?'<h3>Antes de preparar la fila</h3>'+errs.map(([k,t])=>act('go:'+k,icon('arrow')+e(t))).join(''):''
}
function proDemo(d){
 let i=d.instrument,values={'RAPID3':[4,3],'BASDAI':[4,2,3,1,2,0.5],'BASFI':[2,5,4,0,1,2,0,2,1,3],'EVA':[2,4],'ESSPRI':[6,2,3],'EVA LES':[2,4,3]}
 if(i==='RAPID3')Q.mdhaq.ids.forEach((k,j)=>d[k]=String([0,1,1,0,2,0,0,1,0,1][j]))
 pros[i][0].forEach((k,j)=>d[k]=String(values[i][j]));d.apoyo='Con ayuda de lectura';d.momento=s.hora
}
function fill(){
 const prevIns=s.bloques.pro?.data.instrument
 s.identidad='Comprobada'
 keyset().forEach(k=>{
 let b=s.bloques[k]=fresh(k)
 if(isPro(k)){if(k==='pro')b.data.instrument=prevIns||p[14];proDemo(b.data)}else b.data=structuredClone(example[k])
 b.close=needs(k,b)?{route:'Seguimiento',action:({tec:'Reforzar técnica',start:'Verificar inicio',igra:'Revisar resultado',mp:'Confirmar cita',call:'Contactar'})[k]||'Confirmar respuesta de Reuma',owner:'Enfermería de Reuma',when:['igra','mp','call'].includes(k)?'Hoy':'Próxima consulta'}:{route:'Resuelto'}
 })
 dirty=true;folded.clear();render();$('notice').textContent='Ejemplo cargado. Puedes modificar cada respuesta antes de revisar el informe.';go(keyset()[0]||'acciones')
}
const labels={vital:{pas:'Sistólica',pad:'Diastólica',fc:'FC',peso:'Peso',talla:'Talla',temperatura:'Temperatura'},uso:{uso:'Uso',omisiones:'Omisiones',tol:'Tolerancia',barrera:'Barreras'},tec:{sesion:'Sesión',persona:'Aprendiz',demo:'Demostración',practica:'Práctica observada',auto:'Autonomía',dificultad:'Dificultad',refuerzo:'Refuerzo'},evo:{cambio:'Evolución',areas:'Áreas',impacto:'Limitación'},edu:{dest:'Destinatario',temas:'Contenidos',comprende:'Comprensión'},start:{estado:'Primera administración',fechaInicio:'Fecha',prueba:'Evidencia'},igra:{fase:'Estado'},mp:{cita:'Petición',dia:'Fecha'},coord:{equipo:'Equipo',asunto:'Motivo',estado:'Estado'},inc:{tipo:'Tipo',hecho:'Actuación',formal:'Notificación'},call:{resultado:'Contacto',tema:'Motivo',respuesta:'Actuación'},diff:{campo:'Campo',contrast:'Contraste'}}
const units={pas:' mmHg',pad:' mmHg',fc:' lpm',talla:' cm',peso:' kg',temperatura:' °C'}
function summary(k){
 const b=s.bloques[k],d=b.data,t=b.status==='Realizada'?'':b.status+' ('+(b.reason||'motivo pendiente')+'). '
 if(b.status==='No realizada')return t
 return t+(isPro(k)?score(d).texto+' · '+[d.apoyo,d.momento].filter(Boolean).join(' · '):Object.keys(labels[k]).filter(n=>some(d[n])).map(n=>labels[k][n]+' · '+(Array.isArray(d[n])?d[n].join(', '):d[n])+(units[n]||'')).join('. '))+(k==='tec'?'. Material de entrenamiento':'')
}
const motivo=()=>motives.find(r=>r[0]===s.motivo)[1]
function report(){
 const done=[],todo=[],ask=[],other=[]
 for(let k of keyset()){
  const b=s.bloques[k],z=b.close,line=(isPro(k)?'Medición':names[k])+' — '+summary(k)
  if(b.status!=='Realizada'||!z.route||problem(k)||k==='call'&&b.data.resultado!=='Atendido')other.push(line)
  else if((z.route==='Resuelto'&&!needs(k,b))||['tec','edu','pro','vital'].includes(k)||isPro(k))done.push(line)
  else other.push(line)
  if(z.route&&z.route!=='Resuelto'){
    todo.push(keyName(k)+' — '+(z.action||'Acción pendiente')+' · '+(z.owner||'Sin asignar')+' · '+(z.due||z.when||'Sin fecha'))
    if(z.route!=='Seguimiento')ask.push(keyName(k)+' — '+(z.ask||'Sin concretar'))
  }
 }
 return [['Resuelto por Enfermería',done],['Observaciones y actuaciones pendientes de cierre',other],['En seguimiento por Enfermería y equipos asignados',todo],['Requiere valoración médica',ask]]
}
function rowData(){
 let b=structuredClone(s.bloques)
 for(let [k,obj] of Object.entries(b)){
  obj.referencia='ENF-'+p[2]+'-'+k;obj.referenciaCatalogo=isPro(k)?codes.pro:codes[k]
  if(k==='tec')obj.referenciaCatalogo=[obj.data.demo==='Sí'?'I45':'',obj.data.practica==='Sí'?'I46':'',obj.data.refuerzo==='Sí'?'I48':''].filter(Boolean).join(' · ')||'B27'
  if(k==='call')obj.referenciaCatalogo=obj.data.resultado==='Atendido'?'I61':obj.data.resultado==='No responde'?'I62':'I60'
  if(isPro(k)&&obj.status==='No realizada')obj.medicion=null
  if(isPro(k)&&obj.status!=='No realizada'){
   const vals=obj.data;obj.medicion={version:'Reuma demo · bcccb39',informante:'Paciente',...score(vals)}
   for(let field of [...(vals.instrument==='RAPID3'?Q.mdhaq.ids:[]),...pros[vals.instrument][0]])vals[field]=some(vals[field])?Number(vals[field]):null
  }
  if(obj.close.route&&obj.close.route!=='Resuelto')obj.close.tarea_id=obj.referencia+'-T1'
  if(k==='vital')for(let [n,v] of Object.entries(obj.data))obj.data[n]=some(v)?{valor:Number(v),unidad:units[n].trim()}:null
 }
 return {'Versión':'ENF-03.1-DEMO','Contacto':'ENF-'+p[2],'CIP ficticio':$('idPaciente').value,'Centro':p[1],'Profesional':'ENF-DEMO-01','Referencia':p[2],'Patología':p[3],'Fecha':s.fecha,'Hora':s.hora,'Tipo':cls(),'Canal':s.canal,'Origen':s.origen,'Agenda':s.agenda,'Motivo':s.motivo+' · '+motivo(),'Identidad':s.identidad,'Duración min':s.minutos,'Actuaciones JSON':JSON.stringify(b)}
}
function openModal(h,html,buttons=''){
 $('modalHead').textContent=h;$('modal').innerHTML=html;$('buttons').innerHTML=buttons;$('dialogMsg').textContent='';if(!$('dlg').open)$('dlg').showModal();$('dlg').scrollTop=0
}
function review(){
 const errs=issues()
 if(s.identidad!=='Comprobada'){showCheck=true;update();go('contacto');openModal('Comprueba la identidad','<p>Confirma a quién pertenece la ficha del ejemplo. Si hay dudas, no se puede asociar esta actuación.</p>',act('close','Volver al contacto','principal'));return}
 let title='Enfermería de Reuma · '+motivo(),ctx=[$('idPaciente').value,$('dx').textContent,p[1],s.fecha.split('-').reverse().join('/'),s.hora,s.canal,cls(),p[2],'ENF-DEMO-01'].join(' · ')
 let sections=report().filter(([l,items],i)=>i!==1||items.length)
 preview=[title,ctx,...sections.map(([l,items])=>l+'\n'+(items.join('\n')||'Sin información registrada en este contacto.'))].join('\n\n')
 let tr=sections.map(([l,items])=>'<h3>'+e(l)+'</h3>'+(items.length?'<ul>'+items.map(x=>'<li>'+e(x)+'</li>').join('')+'</ul>':'<p class="muted">Sin información registrada en este contacto.</p>')).join('')
 openModal('Qué recibe Reumatología',(errs.length?strip('Vista previa incompleta. Revisa los datos antes de copiar.','warn'):'')+'<b>'+e(title)+'</b><p class="muted">'+e(ctx)+'</p>'+tr+'<details><summary>Nota de evolución generada</summary><pre>'+e(preview)+'</pre></details>'+(!errs.length?'<details><summary>Datos estructurados · una fila de prueba</summary><pre>'+e(JSON.stringify({...rowData(),'Actuaciones JSON':JSON.parse(rowData()['Actuaciones JSON'])},null,2))+'</pre></details>':'')+strip('Una solicitud de valoración no acredita recepción ni decisión médica. Copiar no guarda el acto.'),
 act('close','Volver al formulario','secundario')+(errs.length?act('check','Revisar pendientes','principal'):act('note','Copiar nota','secundario')+act('excel','Copiar fila para Excel','principal')))
}
async function copy(note=false){
 if(issues().length){check();return}
 let value=note?preview:Object.values(rowData()).join('\t')
 const ok=note?'Nota de ejemplo copiada.':'Fila de ejemplo copiada. Pégala una vez en una hoja vacía, fuera de los libros asistenciales.'
 try{
  if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(value)
  else throw Error('Copia manual')
  if($('dlg').open)$('dialogMsg').textContent=ok
  else $('barText').innerHTML='<b class="ready">'+ok+'</b>'
 }catch{
  openModal('Copia manual de prueba','<p>El navegador no ha permitido la copia automática. Pulsa Ctrl+C o ⌘C para copiar la selección. Utiliza solo una hoja de prueba vacía.</p><textarea id="manual" readonly></textarea>',act('close','Volver al formulario','secundario'))
  $('manual').value=value;$('manual').select()
 }
}
function check(){
 if($('dlg').open)$('dlg').close()
 showCheck=true;update();let v=issues()
 if(v.length){$('notice').textContent=v[0][1];if(v[0][0]==='cierre')$('errors').scrollIntoView({block:'center'});else{go(v[0][0]);openModal('Revisar el registro',v.map(([k,t])=>act('jump:'+k,icon('arrow')+e(t))).join(''),act('close','Volver al formulario','secundario'))}}
}
function about(){
 openModal('ENF-03.1 · Cómo probar la propuesta','<p>Elige un caso ficticio y pulsa <b>Cargar respuestas de ejemplo</b> para recorrer el formulario. Puedes editarlo antes de generar la nota. Cada cambio de caso descarta el contacto anterior tras confirmación si se ha editado.</p><h3>Qué viene de Reuma</h3><p>La cabecera de seguimiento conserva la distribución y los campos de identificación, diagnóstico y tratamiento. La fecha es la del contacto. El resto de datos clínicos de la cabecera se consultan en modo lectura.</p><p>Se han integrado los estilos del módulo, la fuente Inter, los controles de Reuma, la construcción del MDHAQ, las EVA y las funciones de cálculo de RAPID3, BASDAI, BASFI y ESSPRI. El formulario solo muestra puntuaciones si dispone de las respuestas necesarias. En EspAax puedes combinar BASDAI y BASFI. En Sjögren, ESSPRI y EVA. HAQ y PsAID quedan para el diseño específico.</p><h3>Qué propone Enfermería</h3><p>Un motivo principal y varias intervenciones compatibles. Se pueden elegir 14 motivos de la matriz. Los bloques de ejemplo cubren una parte del catálogo de 85 intervenciones. El motivo no da ninguna de ellas por hecha. Las actividades de grupo y de unidad quedan fuera de esta ficha individual.</p><p>El cierre agrupado solo afecta a los bloques completos sin destino ni pendientes identificados. Elige «Ambos» para dejar una tarea y una pregunta médica. El informe y la fila conservan el mismo contacto.</p><h3>Alcance de la prueba</h3><p>Solo datos ficticios. La información se mantiene en esta pestaña hasta recargar. El botón de Excel copia una única fila tabulada con el detalle en un campo JSON. Es una prueba de transporte, sin plantilla aprobada ni importación. Usar una hoja vacía. No hay integración con JARA, avisos, servidor ni guardado.</p><p class="muted">ENF-02 · B01 a B05 y selección de bloques específicos. Referencia de Reuma · promueve/nexus-v4 · bcccb39. Los controles de ejemplo requieren validación clínica y local antes de un piloto.</p>',act('close','Volver','principal'))
}

function jumpTarget(k){return $(k==='head'?'head':'section-'+k)}
function go(k){if(folded.has(k)){folded.delete(k);render()}jumpTarget(k)?.scrollIntoView({block:'start'});mark()}
function mark(){let buttons=[...$('nav').querySelectorAll('button')],hit=buttons[0]
 for(let btn of buttons){btn.removeAttribute('aria-current');let node=jumpTarget(btn.dataset.do.split(':')[1]);if(node&&node.getBoundingClientRect().top<=100)hit=btn}
 if(window.scrollY+innerHeight>=document.documentElement.scrollHeight-4)hit=buttons.at(-1)
 hit?.setAttribute('aria-current','page')
}
function changed(){dirty=true;$('notice').textContent=''}
function clearDeps(key,v){
 const [,k,,field]=key.split('.'),b=s.bloques[k]
 if(!b)return
 const d=b.data
 let remove=a=>a.forEach(k=>delete d[k])
 if(key.endsWith('.status')){
  delete b.reason
  if(v==='No realizada')b.data=isPro(k)?{instrument:b.data.instrument}:{}
  b.close={}
 }
 if(field==='practica'&&v!=='Sí')remove(['auto','dificultad'])
 if(field==='auto'&&!['Con ayuda','No lo consigue'].includes(v))remove(['dificultad'])
 if(field==='omisiones'&&v!=='Sí')remove(['barrera'])
 if(field==='resultado'&&v!=='Atendido')remove(['tema','respuesta'])
 if(field==='cita'&&v!=='Cita confirmada')remove(['dia'])
 if(k==='start'&&field==='estado')remove(['fechaInicio','prueba'])
 if(field==='route'){
  if(v==='Resuelto')b.close={route:v}
  else if(v==='Seguimiento')delete b.close.ask
 }
 if(field==='when'&&v!=='Fecha concreta')delete b.close.due
 if(key.includes('.data.')&&b.close.route==='Resuelto'&&needs(k,b))b.close={}
}
document.addEventListener('click',ev=>{
 let el=ev.target.closest('button[data-do]');if(!el)return
 let [op,key,v]=el.dataset.do.split(':')
 if(op==='close')return $('dlg').close()
 if(op==='jump'){$('dlg').close();return go(key)}
 if(op==='go')return go(key)
 if(op==='review')return review()
 if(op==='excel')return copy(false)
 if(op==='note')return copy(true)
 if(op==='check')return check()
 if(op==='about')return about()
 if(op==='reset'){if(!dirty||confirm('¿Descartar los cambios y recuperar este caso de ejemplo?'))init(id);return}
 if(op==='fold'){
  if(key){folded.has(key)?folded.delete(key):folded.add(key);render(el)}
  else{collapsed=!collapsed;$('cab').hidden=collapsed;$('compact').hidden=!collapsed;el.setAttribute('aria-expanded',!collapsed);el.textContent=collapsed?'Ver todos los datos':'Contraer datos'}
  return
 }
 if(op==='fill'){
  if(!dirty||confirm('¿Sustituir las respuestas actuales por datos ficticios en los bloques seleccionados?'))fill();return
 }
 if(op==='more'){const n='pro_'+key;s.bloques[n]=fresh(n);folded.delete(n);changed();render();go(n);return}
 if(op==='profill'||op==='secondfill'){let b=s.bloques[key||'pro'];if(Object.keys(b.data).length>1&&!confirm('¿Sustituir las respuestas de este cuestionario por las del ejemplo?'))return;proDemo(b.data);b.status='Realizada';delete b.reason}
 if(op==='bulk'){
  let n=0;for(let k of keyset()){let b=s.bloques[k];if(!problem(k)&&!needs(k,b)&&b.status==='Realizada'&&!b.close.route){b.close.route='Resuelto';n++}}
  changed();render(el);$('errors').insertAdjacentHTML('beforebegin',strip(n?n+' bloques marcados como resueltos. Revisa las excepciones.':'No hay más bloques completos sin destino que se puedan resolver juntos.'));return
 }
 if(op==='toggle'&&el.closest('#order')&&s.bloques.diff)return go('diff')
 if(op==='toggle'){
  const b=s.bloques[key]
  if(b){if((Object.keys(b.data).some(x=>x!=='instrument')||b.close.route||b.status!=='Realizada')&&!confirm('¿Retirar este bloque y descartar solo sus respuestas y tareas?'))return;delete s.bloques[key];if(key==='pro'&&added().length){let n=keyset().find(k=>k.startsWith('pro_'));s.bloques.pro=s.bloques[n];delete s.bloques[n];folded.delete('pro')}}
  else{s.bloques[key]=fresh(key);folded.delete(key)}
 }
 if(op==='pick'){
  if(key.endsWith('.route')&&v==='Resuelto'&&needs(keyset().find(k=>key==='bloques.'+k+'.close.route'),s.bloques[key.split('.')[1]])){openModal('Queda una gestión abierta','<p>Elige seguimiento, valoración médica o ambos. Si se ha resuelto la gestión, actualiza primero el dato que la mantiene abierta.</p>',act('close','Volver','principal'));return}
  if(get(key)===v)return
  if(key.endsWith('.status')&&v==='No realizada'&&Object.keys(s.bloques[key.split('.')[1]].data).some(x=>x!=='instrument')&&!confirm('Al marcar «No realizada» se quitarán los datos y la continuidad del bloque. ¿Continuar?'))return
  set(key,v);clearDeps(key,v)
 }
 if(op==='multi'){let vs=get(key)||[];set(key,vs.includes(v)?vs.filter(x=>x!==v):[...vs,v])}
 changed();render(el)
 if(op==='toggle'&&key==='diff'&&s.bloques.diff)go('diff')
})
document.addEventListener('input',ev=>{
 const el=ev.target,k=el.dataset.key
 if(!k||el.tagName==='SELECT')return
 set(k,el.value);changed()
 if(k==='fecha')for(let x of document.querySelectorAll('input[data-key$=".due"]'))x.min=s.fecha
 update()
})
document.addEventListener('change',ev=>{
 const el=ev.target,k=el.dataset.key
 if(el.id==='case'){
  if(dirty&&!NexusConfirmarDescarte()){el.value=id;return}
  init(Number(el.value));return
 }
 if(!k||el.tagName!=='SELECT')return
 if(k==='bloques.pro.data.instrument'){
   let b=s.bloques.pro
   if((Object.keys(b.data).length>1||b.close.route)&&!confirm('¿Cambiar de instrumento y descartar las respuestas y la continuidad de esta medición?')){el.value=b.data.instrument;return}
   s.bloques.pro=fresh('pro')
 }
 set(k,el.value);changed();clearDeps(k,el.value)
 if(k.includes('.mdhaq'))update();else render(el)
})
$('case').innerHTML=patients.map((x,i)=>option(i,x[0],0)).join('');$('iconuser').innerHTML=icon('user')
addEventListener('scroll',mark,{passive:true});init(0)
