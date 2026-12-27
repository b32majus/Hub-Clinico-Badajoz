const moduloEnf = 6;
const $=s=>document.getElementById(s);
const icon=(k)=>'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+({
 user:'M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 7v5l3 2',
 list:'M8 5H5v16h14V5h-3 M9 3h6v4H9z M9 12h6 M9 16h6',
 add:'M5 12h14M12 5v14',down:'M5 9l7 7 7-7',pulse:'M2 12h6l3-9 4 18 3-9h4',
 book:'M12 6C8 3 6 4 2 4v15c4-1 6-1 10 2 4-3 6-3 10-2V4c-4-1-6-1-10 2v15',
 file:'M5 2h10l4 4v16H5z M14 2v5h5 M9 12h6 M9 16h4',ok:'M4 12l5 5L20 6',
 arrow:'M4 12h16 M14 6l6 6-6 6',talk:'M4 4h16v13H9l-5 4z M8 9h8 M8 13h5',folder:'M3 5h7l2 3h9v12H3z'
})[k]+'"/></svg>';
const escapeText=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),e=escapeText;
const act=(cmd,label,style='discreto')=>'<button class="nx-boton nx-boton--'+style+' nx-boton--pequeno" data-do="'+cmd+'">'+label+'</button>';
const option=(v,label,sel)=>'<option value="'+e(v)+'" '+(sel===v?'selected':'')+'>'+e(label)+'</option>';
function get(path){return path.split('.').reduce((x,k)=>x?.[k],s)}
function set(path,v){let a=path.split('.'),last=a.pop(),x=a.reduce((o,k)=>o[k],s);x[last]=v}
const chip=(a,l,on)=>'<button type="button" class="pv-chip" data-do="'+a+'" aria-pressed="'+!!on+'"><span class="pv-chip__mark" aria-hidden="true"></span>'+e(l)+'</button>'
function group(key,label,ls,m=false){
 let v=get(key);return '<div class="question" role="group" aria-label="'+e(label)+'"><div class="label">'+label+(m?' <small>Varias opciones</small>':'')+'</div><div class="pv-chips">'+ls.map((x,i)=>chip((m?'multi:':'pick:')+key+':'+x,x,m?(v||[]).includes(x):v===x)).join('')+'</div></div>'
}
function sel(key,l,ls,empty='Seleccionar…'){
 let v=get(key);return '<label class="nx-campo"><span class="nx-campo__etiqueta">'+l+'</span><select data-key="'+key+'" class="nx-campo__control">'+(empty?option('',empty,v):'')+ls.map(x=>typeof x==='string'?option(x,x,v):option(...x,v)).join('')+'</select></label>'
}
const input=(key,l,type='number',attrs='')=>'<label class="nx-campo"><span class="nx-campo__etiqueta">'+l+'</span><input type="'+type+'" class="nx-campo__control" data-key="'+key+'" value="'+e(get(key))+'" '+attrs+'></label>';
const strip=(t,w='')=>'<p class="hint '+w+'">'+t+'</p>'
function openModal(h,html,buttons=''){
 $('modalHead').textContent=h;$('modal').innerHTML=html;$('buttons').innerHTML=buttons;$('dialogMsg').textContent='';if(!$('dlg').open)$('dlg').showModal();$('dlg').scrollTop=0
}
async function copy(note=false){
 if(issues().length){check();return}
 let value=note==='headers'?Object.keys(rowData()).join('\t'):note?preview:Object.values(rowData()).join('\t')
 const ok=note==='headers'?'Cabeceras copiadas.':note?'Nota de ejemplo copiada.':'Fila de ejemplo copiada. Pégala una vez en una hoja vacía, fuera de los libros asistenciales.'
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
const day='2026-12-28',fmt=v=>v?v.split('-').reverse().join('/'):'Sin fecha',yes=['Sí','No','No consta'],present=x=>x!==''&&x!=null,show=x=>present(x)?e(x):'—'
const control=(key,label,ls)=>sel(key,label,ls,'Seleccionar…'),date=(key,l,max=day)=>input(key,l,'date',max?'max="'+max+'"':''),grid=(...x)=>'<div class="grid mt">'+x.join('')+'</div>',buttons=(key,l,ls)=>'<div class="mt">'+group(key,l,ls)+'</div>'
function fold(){$('cab').hidden=!expanded;$('compact').hidden=expanded;$('fold').textContent=expanded?'Contraer ficha':'Ver ficha de Reuma';$('fold').setAttribute('aria-expanded',expanded)}
const casos=[
['Badajoz','Dos demandas','081','AR','ar','Una duda sobre técnica y una cita pendiente. Resuelve solo la primera.'],
['Mérida','Segundo intento','082','EspA axial','espa','No responde a la llamada. Registra el intento y quién lo retomará.'],
['Cáceres','Renovación y acceso','083','APs','aps','Hay una respuesta del prescriptor. Farmacia aún no ha confirmado el cierre.'],
['Badajoz','Incidencia comunicada','084','LES','les','Reuma acusa recibo. La valoración sigue pendiente.'],
['Mérida','Retorno al paciente','085','Sjögren','sjogren','El equipo responde y se devuelve la información. Comprueba el cierre.'],
['Cáceres','Identidad dudosa','086','AR','ar','Solo procede documentar una gestión de identificación sin contenido clínico.']]
const temas=['Síntomas o posible brote','Tolerancia y seguridad','Duda sobre técnica','Tratamiento','Renovación','Acceso o recogida','Cita o prueba','Informe o trámite','Autocuidado','Otra consulta'],equipos=['Enfermería de Reuma','Reumatología','Farmacia Hospitalaria','Preventiva','Hospital de Día','Atención Primaria','Admisión','Otro equipo'],pasos=['Contacto','Asuntos','Coordinación','Continuidad'],via=['Teléfono','Presencial','Mensajería corporativa','Historia clínica','Videollamada'],estados=['Preparado','Enviado','Con acuse','Con respuesta'],resultados=['Atendido','Sin respuesta','No acude','Gestión entre profesionales'],actos=['Información facilitada','Técnica revisada','Documentación revisada','Consulta trasladada','Cita gestionada','Circuito local activado','Sin actuación todavía'],destinos=['Paciente','Persona cuidadora autorizada','Profesional'],alarmas=['No comprobadas','Sin señales según protocolo','Señal identificada','No valorable'],motivos=['Aclarar información','Valoración clínica','Confirmar cita','Resolver acceso','Revisar renovación','Comprobar documentación'],devol=['Pendiente','Intento sin respuesta','Paciente informado','Persona autorizada informada','No procede'],planes=['Reintentar contacto','Consultar al equipo','Comprobar respuesta','Devolver información','Verificar acceso','Confirmar cita','Revisar evolución','Verificar identidad','Confirmar recepción'],disp=['Resuelto','En seguimiento','Requiere valoración','Seguimiento y valoración']
let s,id,p,active,dirty,expanded,preview,seq,num
const nuevoMensaje=()=>({ref:'M'+(++num)})
const safe=()=>s.identidad==='Comprobada'&&id!==5,fallo=()=>resultados.slice(1,3).includes(s.resultado),real=()=>safe()&&!!s.resultado&&!fallo(),lista=()=>real()?s.asuntos:[s.gestion],codigo=()=>safe()?'DEMO-'+p[2]:'Sin vincular',inc=x=>x.incidente==='Sí',renew=x=>x.tema===temas[4],row=(...a)=>'<div class="row spread mt">'+a.join('')+'</div>',box=(t,h)=>'<div class="plan"><h3>'+t+'</h3>'+h+'</div>',key=i=>real()?'asuntos.'+i+'.':'gestion.',fecha=(k,l)=>date(k,l),future=(k,l)=>input(k,l,'date','min="'+day+'"'),hora=(k,l)=>input(k,l,'time'),codigoD=()=>s.demanda,make=()=>({ref:'A'+(++seq),mensajes:[],plan:{},evento:{},ren:{}}),revisar=x=>x.cierre!==disp[0],needEvent=x=>temas.slice(0,2).includes(x.tema)
function init(n){window.registroClave=parent.clave();
 id=n;p=casos[n];active=seq=num=0;dirty=expanded=false
 s={demanda:'D-'+(201+n),fecha:day,hora:'10:00',intento:n===1?'2':'1',canal:'Teléfono',identidad:n===5?'Dudosa':'',asuntos:[make()],gestion:{ref:'G1',plan:{},mensajes:[]}}
 $('case').value=id;$('notice').textContent='';$('brief').innerHTML='<b>'+p[0]+' · '+p[1]+'</b><br>'+p[5]
 $('dx').textContent=p[0];$('ptitle').textContent=n===5?'Pendiente de identificar':'DEMO-'+p[2]+' · '+p[3]+' · '+s.demanda
 for(let [k,v] of Object.entries({idPaciente:'DEMO-'+p[2],nombrePaciente:'Paciente ficticio '+p[2],fechaVisita:day,tratamientoActual:'Sin confirmar',diagnosticoPrimario:p[4]}))$(k).value=n===5?'':v
 $('compact').textContent=n===5?'Sin vínculo clínico · '+s.demanda:'Reumatología · '+p[0]+' · '+fmt(day)+(n===2?' · REN-083 · línea L2 de prueba':'')
 $('fechaVisita').readOnly=true;$('fold').hidden=n===5;$('order').innerHTML=''
 fold();render();scrollTo(0,0)
}
function contacto(){
 return grid(control('identidad','Identidad y vínculo',id===5?['Dudosa']:['Comprobada','Dudosa']),control('origen','Origen',['A demanda','Devolución de llamada','Aviso de equipo','Revisión sin paciente']),control('canal','Canal',via),hora('hora','Hora'),input('intento','Número de intento','number','min="1" step="1"'),control('solicitante','Quién inició la demanda',['Paciente','Persona cuidadora','Equipo asistencial','Sin identificar']))+buttons('resultado','Resultado del contacto',resultados)+(s.resultado===resultados[0]&&safe()?buttons('interlocutor','Con quién se habló',destinos):'')+(!safe()?strip('Hasta confirmar la identidad solo se puede registrar una gestión sin datos clínicos.','warn'):fallo()?strip('El intento queda ligado a la demanda. No se crea una visita ni se registran valoraciones.'):'')+(real()?strip('Un contacto admite varios asuntos. Cada uno tendrá su propio resultado y responsable.'):'')
}
function asunto(x,i){
 let k=key(i),z=k+'evento.',u=x.evento,r=k+'ren.'
 let h=row('<b>Asunto '+(i+1)+'</b>',s.asuntos.length>1?act('drop:'+i,'Retirar asunto'):'')+buttons(k+'tema','Motivo de la demanda',temas)
 if(!x.tema)return h
 if(renew(x)||x.tema===temas[5]){
 h+=grid(control(r+'acceso','Situación de acceso',['Sin incidencia referida','Recogida pendiente','Dificultad de desplazamiento','Sin disponibilidad referida','Por comprobar']),control(r+'fh','Cierre por Farmacia',['Pendiente','Confirmado','Sin información']))
 if(renew(x))h+=grid(control(r+'ref','Referencia de renovación',id===2?['REN-083 · L2','Sin vínculo confirmado']:['Sin vínculo confirmado']),date(r+'caduca','Caducidad comunicada, si consta',''),control(r+'respuesta','Actuación de Enfermería',['Trasladada al prescriptor','Comprobación documental','Pendiente de revisar']),control(r+'hecho','Renovación efectiva',['Confirmada','Pendiente','No consta']),x.ren.hecho==='Confirmada'?fecha(r+'fecha','Fecha efectiva documentada'):'')+strip('Una petición o una respuesta del prescriptor no confirma la renovación ni la recogida.')
 }
 h+=buttons(k+'incidente','¿Se registra una incidencia?',needEvent(x)?['Sí']:['Sí','No'])
 if(inc(x)){
 h+=grid(control(z+'tipo','Incidencia',['Cambio de síntomas','Posible problema de tolerancia','Situación de seguridad','Error referido','Interrupción referida','Problema organizativo','Otro']),control(z+'fuente','Fuente',['Paciente','Persona autorizada','Equipo','Historia clínica']),fecha(z+'inicio','Inicio referido, si consta'),control(z+'evolucion','Evolución',['Mejoría','Sin cambios','Empeoramiento','Resuelta','Desconocida']))+buttons(z+'alarma','Comprobación según protocolo local',alarmas)
 if(u.alarma===alarmas[2])h+=strip('Aplica el circuito asistencial local. El registro no envía alertas ni sustituye la comunicación directa.','warn')
 h+=grid(control(z+'aviso','Notificación formal',['No procede','Pendiente','Realizada','Sin confirmar']),u.aviso==='Realizada'?input(z+'referencia','Referencia ficticia','text','maxlength="35"'):'')
 }
 return h+group(k+'hecho','Actuaciones realizadas',actos,true)+grid(control(k+'orientacion','Orientación o acuerdo',['Duda resuelta','Revisión programada','Pendiente de equipo','Circuito local','Por concretar']),input(k+'detalle','Matiz opcional · solo datos ficticios','text','maxlength="220"'))
}
function mensajes(x,i){
 let k=key(i)
 return buttons(k+'coord','¿Necesita coordinación?',['Sí','No'])+(x.coord!=='Sí'?'':x.mensajes.map((m,j)=>{
 let a=k+'mensajes.'+j+'.',v=estados.indexOf(m.estado)
 return section(row('<b>Comunicación '+(j+1)+'</b>',act('remove:'+i+':'+j,'Retirar')),grid(control(a+'equipo','Destinatario',equipos),control(a+'objeto','Objeto',motivos),control(a+'via','Canal de entrega',via))+buttons(a+'estado','Último hito documentado',estados)+(v>0?grid(fecha(a+'envio','Envío'),hora(a+'hora','Hora de envío'),v>=2?fecha(a+'acuse','Acuse'+(v===3?' · si consta':'')):''):'')+(v===3?grid(fecha(a+'recibida','Fecha de respuesta'),control(a+'respuesta','Respuesta',['Valoración recibida','Cita confirmada','Información facilitada','Solicita información','Pendiente de decisión','Derivación indicada']),input(a+'detalle','Detalle opcional · ficticio','text','maxlength="180"')):''))
 }).join('')+act('addmsg:'+i,'+ Añadir comunicación','secundario'))
}
const section=(t,h)=>'<div class="out">'+t+h+'</div>'
function pendiente(x){
 let reasons=[]
 if(!real())return [safe()?'Contacto pendiente':'Identificación pendiente']
 if(inc(x)&&['No comprobadas','No valorable'].includes(x.evento.alarma)&&x.evento.tipo!=='Problema organizativo')reasons.push('Comprobación de señales pendiente')
 if(!x.tema)reasons.push('Motivo sin completar')
 if(x.coord==='Sí'&&(!x.mensajes.length||x.mensajes.some(m=>m.estado!==estados[3]||['Solicita información','Pendiente de decisión'].includes(m.respuesta))))reasons.push('Falta respuesta o decisión')
 if(inc(x)&&['Pendiente','Sin confirmar'].includes(x.evento.aviso))reasons.push('Notificación pendiente')
 if(inc(x)&&x.evento.alarma===alarmas[2]&&!x.mensajes.some(m=>m.respuesta==='Valoración recibida'))reasons.push('Valoración pendiente')
 if(renew(x)&&(x.ren.hecho!=='Confirmada'||x.ren.ref==='Sin vínculo confirmado'))reasons.push('Renovación sin verificar')
 if((renew(x)||x.tema===temas[5])&&x.ren.fh!=='Confirmado')reasons.push('Cierre de Farmacia pendiente')
 if(!x.retorno||devol.slice(0,2).includes(x.retorno))reasons.push('Devolución pendiente')
 if(['Pendiente de equipo','Por concretar'].includes(x.orientacion)||x.hecho?.includes(actos[6]))reasons.push('Actuación por completar')
 return reasons
}
function cierre(x,i){
 let k=key(i),q=k+'plan.',r=x.plan
 return (real()?buttons(k+'retorno','Devolución de información',devol)+(devol.slice(2,4).includes(x.retorno)?grid(fecha(k+'informado','Fecha de devolución'),control(k+'medio','Canal de devolución',via)):''):'')+(pendiente(x).length?strip(pendiente(x).join(' · '),'warn'):'')+buttons(k+'cierre','Resultado del asunto',pendiente(x).length?disp.slice(1):disp)+(revisar(x)?grid(control(q+'accion','Próxima actuación',planes),control(q+'titular','Responsable actual',equipos),future(q+'revision','Revisar el'),control(q+'relevo','Relevo',['No solicitado','Propuesto','Aceptado','Rechazado']),r.relevo&&r.relevo!=='No solicitado'?control(q+'destino','Equipo propuesto',equipos):'',r.relevo==='Aceptado'?control(q+'acepta','Aceptado por',['Profesional DEMO 02','Profesional DEMO 03']):'',r.relevo==='Aceptado'?hora(q+'hora','Hora de aceptación de hoy'):'')+strip('Responsabilidad actual · '+e(r.relevo==='Aceptado'?r.destino||'Falta destino':r.titular||'Por asignar')+'. La aceptación mantiene el asunto abierto.'):'')
}
function render(b){ if(s.resultado==='Sin respuesta'&&s.origen==='Devolución de llamada'&&s.solicitante&&s.identidad&&s.rapido&&active===0){active=3;s.rapido=false}
 let pos=b?.getBoundingClientRect().top,k=b?.dataset.key,cmd=b?.dataset.do
 if(!safe()&&s.identidad){expanded=false;fold();$('fold').hidden=true;$('ptitle').textContent='Sin vincular · '+s.demanda;$('compact').textContent='Solo gestión de identificación'}
 else if(safe()){$('fold').hidden=false;$('ptitle').textContent=codigo()+' · '+p[3]+' · '+s.demanda;$('compact').textContent='Reumatología · '+p[0]+' · '+fmt(day)+(id===2?' · REN-083 · línea L2 de prueba':'')}
 if(!real()&&[1,2].includes(active))active=0
 let tabs=pasos.map((t,i)=>'<button data-do="step:'+i+'" aria-pressed="'+(active===i)+'" '+(!real()&&[1,2].includes(i)?'disabled':'')+'><span class="index">'+(i+1)+'</span>'+t+'</button>').join('')
 let content=!active?contacto():(active===2?strip('Enviar, recibir un acuse y obtener una respuesta son hitos distintos. No se envían mensajes reales.'):'')+lista().map((x,i)=>box((x.tema||(!real()?'Gestión':'Nuevo asunto'))+' · '+x.ref,[null,asunto,mensajes,cierre][active](x,i))).join('')+(active===1?act('add','+ Añadir asunto','secundario'):'')
 $('form').innerHTML='<section id="workspace" class="pane edu"><div class="tabs big">'+tabs+'</div>'+row('<h2 class="seccion-titulo">'+pasos[active]+'</h2>','<small>'+s.demanda+' · '+fmt(day)+'</small>')+content+section('',row(active?act('step:'+(real()?active-1:0),'Atrás'):'<small>Ejemplo sin persistencia</small>',active===3?act('review','Revisar contacto','principal'):act('step:'+(real()?active+1:3),'Continuar '+icon('arrow'),'principal')))+'</section>'
 if(!s.resultado&&!s.origen&&!active){let bt=document.createElement('button');bt.id='atajo';bt.type='button';bt.className='nx-boton nx-boton--secundario';bt.textContent='Devolución telefónica sin respuesta';bt.onclick=()=>{s.origen='Devolución de llamada';s.canal='Teléfono';s.resultado='Sin respuesta';s.rapido=true;dirty=true;render()};$('form').querySelector('section').prepend(bt)}

 $('barText').innerHTML='<b>'+codigo()+' · '+lista().filter(revisar).length+' de '+lista().length+' sin cerrar</b><br><small>'+(!real()?'Gestión sin visita':'Una fila por contacto')+'</small>'
 $('nav').innerHTML=act('check','Comprobar registro','secundario')
 if(b){let a=[...document.querySelectorAll('[data-key],[data-do]')].find(x=>k?x.dataset.key===k:x.dataset.do===cmd);if(a){a.focus({preventScroll:true});scrollBy(0,a.getBoundingClientRect().top-pos)}}
}
const falta=(o,keys)=>keys.split(' ').some(k=>!o[k]?.length)
function issues(){
 let a=[],add=(n,l)=>a.push([n,l])
 if(falta(s,'identidad origen hora canal resultado solicitante')||!(+s.intento>=1&&Number.isInteger(+s.intento))||real()&&s.resultado===resultados[0]&&!s.interlocutor)add(0,'Completa los datos de contacto y el número de intento.')
 if(s.resultado==='Sin respuesta'&&s.canal==='Presencial')add(0,'Revisa el canal efectivo del intento.')
 for(let [i,x] of lista().entries()){
 let err=(n,t)=>add(n,x.ref+' · '+t),u=x.evento,r=x.plan
 if(real()){
 if(falta(x,'tema incidente hecho orientacion'))err(1,'Indica motivo, incidencia, actuación y orientación.')
 if(inc(x)&&(falta(u,'tipo fuente evolucion alarma aviso')||u.inicio>day||u.aviso==='Realizada'&&!u.referencia?.trim()))err(1,'Revisa el evento, su fecha y la notificación.')
 if(inc(x)&&u.alarma===alarmas[2]&&(!x.hecho?.includes(actos[5])||!x.mensajes.some(m=>m.equipo==='Reumatología'&&m.objeto==='Valoración clínica'&&estados.indexOf(m.estado)>0&&m.envio===day&&m.hora>=s.hora)))err(1,'Señal identificada. Comunicación clínica pendiente. En esta demo se exige Valoración clínica a Reumatología en este asunto desde la hora del contacto. Circuito por validar en cada centro. La maqueta solo admite la entrega si consta la activación del circuito y la comunicación realizada. No marques actuaciones no realizadas.')
 if((renew(x)||x.tema===temas[5])&&falta(x.ren,'acceso fh'))err(1,'Completa acceso y cierre por Farmacia.')
 if(renew(x)&&(falta(x.ren,'ref respuesta hecho')||x.ren.hecho==='Confirmada'&&(!x.ren.fecha||x.ren.fecha>day)))err(1,'Comprueba la renovación y su fecha efectiva.')
 if(!x.coord||x.coord==='Sí'&&!x.mensajes.length)err(2,'Confirma si se coordina y añade cada comunicación.')
 for(let m of x.mensajes){
 let v=estados.indexOf(m.estado)
 if(falta(m,'equipo objeto via estado')||v>0&&falta(m,'envio hora')||v===2&&!m.acuse||v===3&&falta(m,'respuesta recibida'))err(2,'Completa los hitos de cada comunicación.')
 if(m.envio>day||m.acuse>day||m.recibida>day||m.acuse<m.envio&&m.acuse||m.recibida<(m.acuse||m.envio)&&m.recibida)err(2,'Revisa la secuencia de fechas de comunicación.')
 }
 if(!x.retorno||devol.slice(2,4).includes(x.retorno)&&(falta(x,'informado medio')||x.informado>day||x.mensajes.some(m=>m.recibida>x.informado)))err(3,'Revisa la devolución al paciente y su fecha.')
 }
 if(!x.cierre||!revisar(x)&&pendiente(x).length)err(3,'Selecciona un resultado compatible con los pendientes.')
 if(revisar(x)&&(falta(r,'accion titular revision relevo')||r.revision<day||r.relevo!=='No solicitado'&&!r.destino||r.relevo==='Aceptado'&&(falta(r,'acepta hora')||r.hora<s.hora)))err(3,'Revisa la próxima actuación, responsable, fecha y relevo.')
 }
 return a
}
function check(){let a=issues();openModal(a.length?'Pendiente de completar':'Registro completo',a.map(([n,t])=>'<p class="mt">'+act('jump:'+n,pasos[n],'secundario')+' '+e(t)+'</p>').join('')||'Preparado para revisión.')}
function rowData(){
 let casos=lista().map(x=>({...x,evento:inc(x)?{...x.evento,id:s.demanda+'-'+x.ref+'-E'}:undefined,pendientes:pendiente(x),responsable:revisar(x)?x.plan.relevo==='Aceptado'?x.plan.destino:x.plan.titular:null,mensajes:x.mensajes.map((m,j)=>({...m,id:s.demanda+'-'+x.ref+'-'+m.ref}))}))
 return {version:'ENF-03.6',id:s.demanda+'-I'+s.intento,demanda:s.demanda,fecha:day,hora:s.hora,profesional:'DEMO 01',centro:p[0],identidad:s.identidad,cip:safe()?codigo():'',patologia:real()?p[3]:'',origen:s.origen,canal:s.canal,solicitante:s.solicitante,resultado:s.resultado,interlocutor:real()?s.interlocutor||'':'',intento:s.intento,clase:real()?'Atención o coordinación':'Gestión sin visita',abiertos:casos.filter(revisar).length,detalle:JSON.stringify(casos)}
}
function review(){
 if(issues().length)return check()
 let r=rowData(),lines=JSON.parse(r.detalle).sort((a,b)=>+revisar(b)-+revisar(a)).map(x=>{
 let q=x.plan
 return [x.ref+' · '+(x.tema||r.clase)+' · '+x.cierre,x.pendientes.join(' · '),x.responsable?q.accion+' · '+x.responsable+' · '+fmt(q.revision)+' · Relevo '+q.relevo.toLowerCase()+(q.destino?' · '+q.destino:''):'',x.evento?[x.evento.tipo,x.evento.fuente,x.evento.alarma,x.evento.evolucion,'Notificación '+x.evento.aviso].join(' · '):'',...Object.values(x.ren||{}),x.hecho?.join(', '),x.orientacion,x.detalle,...x.mensajes.map(m=>[m.equipo,m.objeto,m.estado,m.respuesta,m.detalle].filter(Boolean).join(' · ')),x.retorno?'Devolución · '+x.retorno:''].filter(Boolean).join('\n')
 })
 preview=[r.id+' · '+codigo()+' · '+fmt(day)+' · '+s.hora,s.resultado+' · '+s.canal+' · Intento '+s.intento,...lines].join('\n\n')
 openModal(real()?'Vista de Reuma':'Gestión sin visita clínica','<div class="note">'+e(preview)+'</div><details><summary>Ver registro estructurado</summary><div class="note">'+e(JSON.stringify({...r,detalle:JSON.parse(r.detalle)},null,2))+'</div></details>'+strip('Maqueta. Sin envío, aviso automático ni cierre de solicitudes reales.'),act('note','Copiar nota','secundario')+act('headers','Copiar cabeceras','secundario')+act('excel','Copiar fila para Excel','principal'))
}
function fill(){
 init(id);Object.assign(s,{identidad:id===5?'Dudosa':'Comprobada',origen:['A demanda','Devolución de llamada','Aviso de equipo','A demanda','Devolución de llamada','A demanda'][id],solicitante:id===5?'Sin identificar':id===2?'Equipo asistencial':'Paciente',resultado:id===1?'Sin respuesta':id===2?'Gestión entre profesionales':'Atendido',interlocutor:id===2?'':'Paciente'})
 if(!id)s.asuntos.push(make())
 for(let [i,x] of lista().entries()){
 let closed=id===4||!id&&!i
 x.cierre=closed?disp[0]:id===3?disp[3]:disp[1]
 if(!closed)x.plan={accion:plans(i),titular:equipos[0],revision:'2026-12-29',relevo:id===1?'Aceptado':'No solicitado',...(id===1?{destino:equipos[0],acepta:'Profesional DEMO 02',hora:'11:15'}:{})}
 if(!real())continue
 Object.assign(x,{tema:temas[[i?6:2,0,4,1,6][id]],incidente:id===3?'Sí':'No',hecho:[actos[!id&&!i?1:3]],orientacion:closed?'Duda resuelta':'Pendiente de equipo',coord:!id&&!i?'No':'Sí',retorno:closed?devol[2]:devol[0]})
 if(closed)Object.assign(x,{informado:day,medio:via[0]})
 if(id===2)x.ren={ref:'REN-083 · L2',acceso:'Recogida pendiente',fh:'Pendiente',respuesta:'Trasladada al prescriptor',hecho:'Pendiente',caduca:'2027-01-11'}
 if(id===3)x.evento={tipo:'Posible problema de tolerancia',fuente:'Paciente',inicio:'2026-12-27',evolucion:'Sin cambios',alarma:alarmas[1],aviso:'Pendiente'}
 if(x.coord==='Sí')x.mensajes=[{...nuevoMensaje(),equipo:equipos[[6,0,1,1,6][id]],objeto:motivos[[2,0,4,1,2][id]],via:via[2],estado:estados[[1,0,3,2,3][id]],envio:day,hora:'10:15',...(id?{acuse:day}:{}),...([2,4].includes(id)?{recibida:day,respuesta:id===2?'Pendiente de decisión':'Cita confirmada'}:{})}]
 }
 dirty=true;render();$('notice').textContent='Ejemplo cargado. Revisa los asuntos y abre la vista de Reuma.';scrollTo(0,0)
}
function plans(i){return planes[[5,0,4,2,3,7][id]]}
function change(k,v,b){
 let old=get(k),arr=k.split('.'),last=arr.pop(),x=arr.length?get(arr.join('.')):s
 if(old===v)return
 if(old&&['identidad','resultado','tema','incidente','coord'].includes(last)&&!confirm('Este cambio reinicia los datos dependientes. ¿Continuar?'))return render()
 if(['identidad','resultado'].includes(k)&&old){s.asuntos=[make()];s.gestion={ref:'G1',plan:{},mensajes:[]};delete s.interlocutor}
 if(last==='tema'&&old){let ref=x.ref;Object.keys(x).forEach(t=>delete x[t]);Object.assign(x,make(),{ref})}
 if(last==='incidente')x.evento={}
 if(last==='coord')x.mensajes=v==='Sí'?[nuevoMensaje()]:[]
 if(last==='aviso')delete x.referencia
 if(last==='hecho'&&typeof v==='string')delete x.fecha
 if(last==='retorno'){delete x.informado;delete x.medio}
 if(last==='cierre'&&v===disp[0])x.plan={}
 if(last==='relevo'||last==='titular'){delete x.destino;delete x.acepta;delete x.hora;if(last==='titular')delete x.relevo}
 if(last==='destino'){delete x.acepta;delete x.hora}
 if(last==='respuesta'&&old)delete x.detalle
 if(last==='estado'){let a=estados.indexOf(v);if(a<3){delete x.respuesta;delete x.recibida;delete x.detalle}if(a<2)delete x.acuse;if(!a){delete x.envio;delete x.hora}}
 if(['equipo','objeto','via','estado','respuesta'].includes(last)&&old){
 let y=s.asuntos[+k.split('.')[1]];delete y.retorno;delete y.informado;delete y.medio;delete y.cierre
 }
 if(['equipo','objeto','via'].includes(last)&&old){for(let t of Object.keys(x))if(!['equipo','objeto','via','ref'].includes(t))delete x[t]}
 set(k,v);dirty=true
 for(let y of lista())if(!revisar(y)&&pendiente(y).length)delete y.cierre
 if(!['text','number','date','time'].includes(b.type))render(b)
}
function go(n){active=n;render();$('workspace').scrollIntoView()}
const sure=()=>!dirty||confirm('¿Descartar este borrador de demanda?')
document.addEventListener('change',ev=>{let b=ev.target;if(b.id==='case'){if(sure())init(+b.value);else b.value=id}else if(b.dataset.key)change(b.dataset.key,b.value,b)})
document.addEventListener('click',ev=>{
 let b=ev.target.closest('button[data-do]');if(!b)return
 let [cmd,k,v]=b.dataset.do.split(':')
 switch(cmd){
 case 'fill':if(sure())fill();break
 case 'reset':if(sure())init(id);break
 case 'step':go(+k);break
 case 'fold':expanded=!expanded;fold();break
 case 'pick':change(k,v,b);break
 case 'multi':{let a=get(k)||[];change(k,a.includes(v)?a.filter(y=>y!==v):v===actos[6]?[v]:[...a.filter(y=>y!==actos[6]),v],b);break}
 case 'add':s.asuntos.push(make());dirty=true;render();document.querySelectorAll('.plan')[s.asuntos.length-1].scrollIntoView();break
 case 'drop':if(confirm('¿Retirar el asunto con sus comunicaciones?')){s.asuntos.splice(+k,1);dirty=true;render()}break
 case 'addmsg':s.asuntos[k].mensajes.push(nuevoMensaje());delete s.asuntos[k].cierre;dirty=true;render();break
 case 'remove':if(confirm('¿Retirar esta comunicación?')){s.asuntos[k].mensajes.splice(+v,1);delete s.asuntos[k].cierre;dirty=true;render()}break
 case 'review':review();break
 case 'check':check();break
 case 'jump':$('dlg').close();go(+k);break
 case 'excel':copy();break
 case 'note':copy(true);break
 case 'headers':copy('headers');break
 case 'close':$('dlg').close();break
 case 'about':openModal('Demanda y coordinación','<p>Abre un caso y completa el ejemplo. Cada asunto puede tener varias comunicaciones. Acuse, respuesta y devolución son independientes. Un intento fallido se registra como gestión.</p>'+strip('Casos ficticios independientes. El relevo y la notificación son registros de prueba. Los estados y las condiciones de cierre requieren validación local. Sin triaje automático. Al recargar se pierde el borrador.'));break
 }
})
$('iconuser').innerHTML=icon('user');$('case').innerHTML=casos.map((x,j)=>option(String(j),x[0]+' · '+x[1],'')).join('');init(0)
