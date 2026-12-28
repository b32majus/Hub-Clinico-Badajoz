// Montar la pantalla con su contexto definitivo en un único turno.
// Una sesión vinculada nunca debe arrancar con el primer paciente del selector.
const plantillaEducacion=document.getElementById('contenidoEducacion');
plantillaEducacion.replaceWith(plantillaEducacion.content);
const moduloEnf = 4;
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
 ['046','APs','aps','Mérida','REU-046','Tratamiento D','Inicio compartido','Paciente y cuidadora practican con el mismo dispositivo. Valora a cada uno por separado.'],
 ['014','AR','ar','Cáceres','REU-014-B','Tratamiento E','Refuerzo de técnica','Se recupera una cita de refuerzo. Comprueba qué ha cambiado desde la formación anterior.'],
 ['032','EspA axial','espa','Mérida','','','Llamada de refuerzo','Comprueba la comprensión por teléfono. La práctica queda por observar.'],
 ['025','APs','aps','Badajoz','REU-025','Tratamiento C','Formación aplazada','Aún no se ha impartido la formación. Acuerda quién retomará la cita.'],
 ['058','LES','les','Badajoz','','','Autocuidados','Resuelve dudas de autocuidado sin abrir una técnica de administración.'],
 ['071','Sjögren','sjogren','Cáceres','','','Reevaluación','Revisa con la persona cuidadora qué contenidos puede explicar y cuáles necesitan apoyo.']
]

const who=['Paciente','Persona cuidadora'],roles=['Ambos',...who],types=['Inicial','Refuerzo','Reevaluación','Resolución de dudas'],channels=['Presencial','Teléfono','Videollamada'],status=['Realizada','Parcial','Aplazada','Sin contacto'],scope=['Educación y técnica','Solo educación','Solo técnica'],under=['Explica sin ayuda','Parcial','Precisa apoyo','Sin comprobar'],aut=['Autónomo','Con ayuda','No consigue realizarla','Sin valorar'],teams=['Enfermería de Reuma','Reumatología','Farmacia Hospitalaria','Hospital de Día','Atención Primaria'],steps=['Sesión','Educación','Técnica','Continuidad'],subjects=['Enfermedad','Objetivo del tratamiento','Uso según prescripción','Conservación','Viajes','Administración','Eliminación','Señales de alarma','Vías de contacto','Seguimiento','Actividad y ergonomía','Impacto emocional','Fotoprotección','Salud oral','Salud ocular','Autocuidado'],goals=['Comprender el tratamiento','Practicar la técnica','Revisar la autonomía','Aclarar dudas','Acordar autocuidados','Verificar la comprensión'],difficulties=['Manipulación','Visión','Comprensión','Temor','Secuencia de pasos','Limitación funcional','Otra','Ninguna observada'],actions=['Observar práctica','Repetir demostración','Comprobar comprensión','Revisar dudas','Concertar formación','Reintentar contacto','Coordinar con otro equipo','Por concretar'],resources=['Guía · DEMO-G01 · v1 · ES','Vídeo · DEMO-V02 · v2 · ES','Ficha accesible · DEMO-L03 · v1 · ES','Material de práctica · DEMO-T01 · v1 · ES','Ninguno'],methods=['Conversación','Demostración','Práctica guiada','Apoyo audiovisual','Explicación con sus palabras'],devices=['Pluma','Jeringa','Otro dispositivo','Sin identificar'],support=['Dispositivo de entrenamiento','Dispositivo real','Audiovisual','Otro','Ninguno'],titles=['Contexto del contacto','Contenidos y comprensión','Demostración y práctica','Resultado y continuidad']
let s,id,p,active,expanded,dirty,preview,origin,previous
const on=()=>status.slice(0,2).includes(s.estado),edu=()=>on()&&[scope[0],scope[1]].includes(s.bloque),tech=()=>on()&&[scope[0],scope[2]].includes(s.bloque),people=()=>s.para==='Ambos'?who:who.filter(a=>a===s.para),valid=()=>s.identidad==='Comprobada'&&(!people().includes(who[1])||s.permiso==='Confirmada'),diff=()=>origin&&parent.origen()!==origin
const multi=(k,l,ls)=>group(k,l,ls,true),section=(t,html)=>'<div class="out"><h3>'+t+'</h3>'+html+'</div>',row=(...items)=>'<div class="row spread mt">'+items.join('')+'</div>',has=(x,a)=>x?.includes(a)
function make(n){
 return {fecha:day,hora:'10:15',canal:n===2?'Teléfono':'Presencial',educacion:{temas:[],respuestas:{}},practicas:[],planes:{},comunicacion:{},objetivos:[]}
}
const oldRef=()=>previous||([1,2,5].includes(id)?{id:['','EDU-014B-01','EDU-032-01','','','EDU-071-01'][id],fecha:'2026-12-15',motivo:{1:'Observar práctica con pluma · paciente con ayuda para manipular el entrenador',2:'Comprobar por teléfono las dudas sobre actividad y autocuidado',5:'Revisar comprensión de los cuidados orales con la persona cuidadora'}[id],cita:day}:null)
function init(n,data=null){window.registroClave=parent.clave();
 id=n;p=casos[n];origin=data;previous=null;expanded=dirty=false;active=0;s=make(n)
 if(data)loadSource(JSON.parse(data))
 $('case').value=id;$('dx').textContent=p[1];$('notice').textContent=''
 for(let [k,x] of Object.entries({idPaciente:'DEMO-'+p[0],nombrePaciente:'Paciente ficticio '+p[0],fechaVisita:s.fecha,tratamientoActual:'Sin dato de uso actual',diagnosticoPrimario:p[2],diagnosticoSecundario:'No consta'}))$(k).value=x
 $('fechaVisita').readOnly=true;$('ptitle').textContent='DEMO-'+p[0]+' · '+p[1]+' · '+p[3]
 $('compact').innerHTML='<b>'+ (p[4]||'Educación sin solicitud asociada')+'</b> '+(p[5]?' · '+p[5]+' · Solicitud de Reuma':'')+' · '+fmt(s.fecha)
 $('order').innerHTML=''
 fold();render();scrollTo(0,0)
}
function loadSource(d){
 let a=d.start;s.hora=d.time||'';s.canal=channels.includes(d.channel)?d.channel:''
 if(!['Inicial','Refuerzo'].includes(a.training))return
 s.tipo=a.training;s.para=a.recipient;s.bloque=scope[0]
 let z=s.educacion;z.temas=a.topics||[];z.respuestas=Object.fromEntries(z.temas.map(t=>[t,{}]));z.metodos=({'Explicación verbal':[methods[0]],'Explicación y práctica':[methods[0],methods[2]],'Demostración':[methods[1]],'Material audiovisual':[methods[3]]})[a.method]||[]
 if(a.material==='Ninguno')z.material=[resources[4]]
 if(who.includes(a.learner)&&a.learner===a.recipient&&['Con dificultad','Sin dificultad'].includes(a.practice)&&d.channel!=='Teléfono'){
 s.practicas=[{persona:a.learner,dispositivo:devices.includes(a.device)?a.device:'',material:a.simulation,demo:a.demo,observada:'Sí',autonomia:({'Autónomo':aut[0],'Precisa ayuda':aut[1],'No valorable':aut[3]})[a.autonomy],dificultad:a.difficulty?[a.difficulty]:[],refuerzo:a.reinforce==='Pendiente de valorar'?'Por valorar':a.reinforce}]
 }
}
function context(){
 let h=grid(control('identidad','Identidad y vínculo', ['Comprobada','Dudosa']),control('canal','Canal',channels),input('hora','Hora del contacto','time'))
 if(s.identidad==='Dudosa')return h+strip('Revisa la identificación en origen. Quedan bloqueadas la vista clínica y la copia.','warn')
 h+=buttons('estado','Situación de la sesión',status)
 if(!s.estado)return h
 if(!on())return h+control('motivo','Motivo registrado',s.estado===status[3]?['Sin respuesta','No acude','Contacto incorrecto']:['Sin disponibilidad','Pendiente de cita','Decisión del paciente','Falta material','Pendiente de coordinación'])+strip('Se registrará una gestión sin datos de formación ni práctica.')
 h+=buttons('tipo','Tipo de intervención',types)+buttons('para','Destinatario',roles)
 if(people().includes(who[1]))h+=buttons('permiso','Participación autorizada de la persona cuidadora',['Confirmada','Sin confirmar'])+(s.permiso!=='Confirmada'?strip('Confirma la participación o limita la sesión al paciente.','warn'):'')
 h+=buttons('bloque','Qué vas a registrar',scope)+multi('objetivos','Objetivos acordados',goals)
 if(s.estado===status[1])h+=control('motivo','Qué ha limitado la sesión',['Tiempo disponible','Falta de material','Dificultad de comprensión','Fatiga','Interrupción','Otra circunstancia'])
 return h
}
function education(){
 let z=s.educacion,t=z.temas,ls=[...subjects],first=[['Administración','Conservación'],['Actividad y ergonomía'],['Actividad y ergonomía'],[],['Fotoprotección'],['Salud oral','Salud ocular']][id]
 first=first||[];ls.sort((a,b)=>+first.includes(b)-+first.includes(a))
 let h=multi('educacion.temas','Contenidos abordados',ls)+multi('educacion.metodos','Cómo se ha trabajado',methods)+multi('educacion.material','Material entregado o recomendado',resources)
 if(t.length)h+=section('Comprensión de cada contenido','<p class="muted mt">Registra lo que cada persona ha podido explicar. Puedes dejar sin comprobar aquello que no se ha evaluado.</p>'+row(...people().map(a=>act('blank:'+a,'Sin comprobar en vacíos · '+a,'secundario')))+t.map(a=>'<div class="assessment" style="--n:'+people().length+'"><strong>'+a+'</strong>'+people().map(b=>control('educacion.respuestas.'+a+'.'+b,b,under)).join('')+'</div>').join(''))
 h+=buttons('educacion.duda','Dudas que siguen abiertas',['Ninguna referida','Tratamiento','Seguridad','Técnica','Acceso','Autocuidados','Otra','Sin explorar'])+buttons('educacion.refuerzo','¿Revisar la educación?', ['Sí','No','Por valorar'])
 return h
}
function technique(){
 let h=strip('Una ficha por persona y dispositivo. La práctica con material real tampoco confirma una administración.')
 for(let [i,x] of s.practicas.entries()){
 let k='practicas.'+i+'.'
 h+='<div class="plan">'+row('<h3>'+ (x.persona||'Aprendiz '+(i+1))+' · '+(x.dispositivo||'Dispositivo por indicar')+'</h3>',act('remove:'+i,'Retirar ficha'))+grid(control(k+'persona','Quién aprende',people()),control(k+'dispositivo','Dispositivo indicado',devices),control(k+'material','Material utilizado',support))
 h+=buttons(k+'demo','Demostración realizada',s.canal==='Teléfono'?yes.slice(1):yes)+buttons(k+'observada','Práctica observada',s.canal==='Teléfono'?['No','No valorable']:['Sí','No','No valorable'])
 if(x.observada==='Sí'){
 h+=buttons(k+'autonomia','Autonomía observada',aut)+multi(k+'dificultad','Dificultades observadas',difficulties)
 if(x.dificultad?.some(a=>a!==difficulties[7]))h+=multi(k+'adaptacion','Qué se hizo durante la sesión',['Nueva demostración','Repetir con apoyo','Adaptar material','Incorporar apoyo','Derivar consulta','Pendiente'])
 }else if(x.observada)h+=strip('Sin valoración de autonomía en este contacto.')+control(k+'causa','Motivo',['Contacto telefónico','Sin dispositivo','Solo demostración','No acepta practicar','Pendiente de otra cita','No se puede observar'])
 h+=buttons(k+'refuerzo','¿Necesita refuerzo técnico?',['Sí','No','Por valorar'])+'</div>'
 }
 return h+row(act('add','+ Añadir aprendiz o dispositivo','secundario'))
}
function needs(){
 let t={}
 if(!on()){if(s.estado)t.gestion='Retomar la formación';return t}
 if(edu()&&['Sí','Por valorar'].includes(s.educacion.refuerzo))t.educacion='Educación · '+s.para
 if(tech())s.practicas.forEach((x,i)=>{if(['Sí','Por valorar'].includes(x.refuerzo))t['p'+i]='Técnica · '+(x.persona||'Ficha '+(i+1))+' · '+(x.dispositivo||'Sin dispositivo')})
 if(s.estado===status[1]&&!Object.keys(t).length)t.completar='Completar la sesión'
 return t
}
const pendingDoubt=()=>edu()&&s.educacion.duda&&!['Ninguna referida','Sin explorar'].includes(s.educacion.duda)
function others(){return previous?.otros?.length?strip('<b>Del contacto anterior · sin revisar aquí</b><br>'+previous.otros.map(e).join('<br>'),'warn'):''}
function continuity(){
 let h=''
 h+=others();if(on()&&oldRef())h+=buttons('anterior','Resultado del objetivo anterior',['Verificado','Parcial','No alcanzado','Sin comprobar'])
 let t=needs()
 if(!Object.keys(t).length)h+=strip('No hay actuaciones de refuerzo seleccionadas. Comprueba las dudas y el resultado de cada bloque.')
 for(let [i,l] of Object.entries(t)){
 let k='planes.'+i+'.',x=s.planes[i]??={}
 h+='<div class="plan"><h3>'+l+'</h3>'+grid(control(k+'accion','Próxima intervención',actions),control(k+'responsable','Responsable previsto',teams),control(k+'estado','Situación',['Por concertar','Cita acordada','Derivación pendiente']))+grid(input(k+'revision','Fecha de comprobación','date','min="'+s.fecha+'"'),x.estado==='Cita acordada'?input(k+'cita','Cita acordada','date','min="'+s.fecha+'"'):'',control(k+'acepta','Aceptación del responsable',['Pendiente','Confirmada']))+'</div>'
 }
 h+=section('Coordinación',buttons('aviso','¿Qué información hay que trasladar?',['Solo resumen','Solicitar valoración','Coordinar atención']))
 if(s.aviso&&s.aviso!=='Solo resumen')h+=grid(control('comunicacion.destino','Equipo destinatario',teams),control('comunicacion.motivo','Motivo',['Técnica','Dudas sobre tratamiento','Seguridad','Acceso','Cita de formación','Apoyo al autocuidado','Otra consulta']),control('comunicacion.estado','Estado documentado',['Por preparar','Preparada','Enviada','Acuse recibido']))+grid(control('comunicacion.responsable','Quién revisa la respuesta',teams),input('comunicacion.revision','Revisar respuesta el','date','min="'+s.fecha+'"'))+strip('El estado se refiere al ejemplo. Esta maqueta no envía mensajes.')
 return h+section('Nota complementaria',input('nota','Solo si falta algún matiz · sin datos reales','text','maxlength="300" autocomplete="off"'))
}
const visible=()=>[0,...(edu()?[1]:[]),...(tech()?[2]:[]),3]
function issues(){
 let a=[],add=(n,l)=>a.push([n,l]),lack=(x,keys)=>keys.split(' ').some(k=>!x?.[k]?.length)
 if(diff())add(0,'La fuente de Vigilancia ha cambiado. Vuelve a abrir la sesión desde la solicitud original.')
 if(s.identidad!=='Comprobada')add(0,'Comprueba la identidad y el vínculo del caso.')
 if(lack(s,'canal hora estado'))add(0,'Indica canal, hora y situación de la sesión.')
 if(s.estado!==status[0]&&s.estado&&!s.motivo)add(0,'Selecciona el motivo de la gestión o sesión parcial.')
 if(on()){

 if(lack(s,'tipo para bloque objetivos'))add(0,'Elige intervención, destinatario, bloques y objetivos.')
 if(people().includes(who[1])&&s.permiso!=='Confirmada')add(0,'Verifica la autorización de la persona cuidadora.')
 if(oldRef()&&!s.anterior)add(3,'Indica qué se comprobó del objetivo anterior.')
 }
 if(on()&&s.anterior==='Verificado'){
 let device=previous?.device||(!previous&&id===1?'Pluma':null)
 if(device&&(!tech()||!s.practicas.some(x=>x.persona===(previous?.persona||'Paciente')&&x.dispositivo===device&&x.observada==='Sí'&&x.autonomia===aut[0])))add(3,'Para verificar la autonomía debe constar una práctica autónoma observada de la misma persona con ese dispositivo. Revisa el resultado anterior.')
 if(!device&&oldRef()&&(!edu()||!s.educacion.temas.length||!s.educacion.temas.some(t=>people().some(b=>s.educacion.respuestas[t]?.[b]===under[0]))))add(3,'Para verificar la comprensión, registra la comprobación correspondiente o cambia el resultado del objetivo previo.')
 if(previous&&!device&&previous.temas?.some(t=>!s.educacion.temas.includes(t)||(previous.persona==='Ambos'?who:[previous.persona]).some(b=>s.educacion.respuestas[t]?.[b]!==under[0])))add(3,'Quedan contenidos del objetivo anterior sin comprobar para los destinatarios. Revisa el resultado.')
 }
 if(edu()){
 let z=s.educacion
 if(lack(z,'temas metodos material duda refuerzo'))add(1,'Completa los contenidos, el método, el material, las dudas y el refuerzo.')
 if(z.temas.some(t=>people().some(b=>!z.respuestas[t]?.[b])))add(1,'Indica la comprensión de cada contenido para cada persona.')
 if(pendingDoubt()&&z.refuerzo==='No'&&s.aviso==='Solo resumen')add(3,'Hay una duda pendiente. Registra un refuerzo educativo o una consulta al equipo.')
 }
 if(tech()){
 if(!s.practicas.length)add(2,'Añade una ficha de técnica.')
 let seen=new Set()
 s.practicas.forEach((x,i)=>{
 let msg=t=>add(2,'Ficha '+(i+1)+' · '+t),k=x.persona+x.dispositivo
 if(lack(x,'persona dispositivo material demo observada refuerzo')||!people().includes(x.persona))msg('Completa persona, dispositivo, material, demostración, práctica y refuerzo.')
 if(s.canal==='Teléfono'&&x.demo==='Sí')msg('Revisa la demostración en una llamada de voz.');if(seen.has(k))msg('Ya existe una ficha para esa persona y dispositivo.');seen.add(k)
 if(x.observada==='Sí'){
 if(!x.autonomia||!x.dificultad?.length)msg('Valora autonomía y dificultades.')
 if(!support.slice(0,2).includes(x.material)||x.dispositivo===devices[3]||s.canal===channels[1])msg('Revisa el material, el canal y el dispositivo antes de acreditar una práctica.')
 if(x.dificultad?.includes(difficulties[7])&&aut.slice(1,3).includes(x.autonomia))msg('Explica qué ha limitado la autonomía.')
 if(x.dificultad?.some(y=>y!==difficulties[7])&&!x.adaptacion?.length)msg('Recoge la intervención ante las dificultades.')
 }else if(!x.causa)msg('Indica por qué no se observó la práctica.')
 })
 }
 for(let [k,l] of Object.entries(needs())){
 let x=s.planes[k]||{}
 if(lack(x,'accion responsable estado revision acepta')||x.revision<s.fecha||x.estado==='Cita acordada'&&(!x.cita||x.cita<s.fecha))add(3,l+' · completa la actuación, la aceptación y las fechas desde el día de contacto.')
 }
 if(!s.aviso)add(3,'Indica si necesitas coordinar la atención.')
 else if(s.aviso!=='Solo resumen'&&(lack(s.comunicacion,'destino motivo estado responsable revision')||s.comunicacion.revision<s.fecha))add(3,'Completa el destinatario, motivo, estado y revisión de la respuesta.')
 return a
}
function render(anchor){
 let pos=anchor?.getBoundingClientRect().top,k=anchor?.dataset.key,cmd=anchor?.dataset.do
 if(!visible().includes(active)||!valid())active=0
 $('brief').innerHTML='<b>'+p[3]+' · '+p[6]+'</b><br>'+p[7]
 let last=oldRef(),vs=visible(),j=vs.indexOf(active)
 let h='<section class="pane edu" id="workspace"><div class="tabs big">'+steps.map((x,i)=>'<button data-do="step:'+i+'" aria-pressed="'+(active===i)+'" '+(i&&(!valid()||!vs.includes(i))?'disabled':'')+'><span class="index">'+(i+1)+'</span>'+x+'</button>').join('')+'</div>'
 h+='<div class="row spread cabline"><h2 class="seccion-titulo">'+titles[active]+'</h2><small>'+fmt(s.fecha)+' · Enfermera DEMO 01</small></div>'
 if(!active&&last)h+='<div class="report"><b>Objetivo anterior · '+last.id+' · '+fmt(last.fecha)+'</b><p>'+e(last.motivo)+'</p>'+(last.cita?'Cita prevista · '+fmt(last.cita):'')+(previous?act('previous','Ver contacto anterior'):'')+'</div>'
 if(!active)h+=others();if(origin&&!active)h+=strip('Procede del borrador de Vigilancia · REU-046. Comprueba los campos recuperados y completa la valoración individual. '+act('source','Ver origen')+act('back','Volver a Vigilancia'))
 if(diff())h+=strip('El borrador de origen ha cambiado. Se bloquea la copia hasta revisar la solicitud. '+act('back','Ir a Vigilancia'),'warn')
 h+=[context,education,technique,continuity][active]()+(active===0&&valid()&&s.bloque==='Solo educación'&&on()?'<h3>Educación y continuidad · Vista breve</h3>'+education()+continuity():'')+section('',row(j?act('step:'+vs[j-1],'Atrás','secundario'):'<small>Solo datos ficticios · Sin guardado al recargar</small>',!active&&valid()&&s.bloque==='Solo educación'&&on()?act('next','Paso a paso','secundario')+act('review','Revisar el contacto','principal'):active===3?act('review','Revisar el contacto','principal'):act('next','Continuar '+icon('arrow'),'principal')) )+'</section>'
 $('form').innerHTML=h
 $('nav').innerHTML='<div class="nx-shell__seccion"><h2 class="nx-shell__titulo">Esta sesión</h2><div class="nx-shell__lista">'+[['top','Ficha del paciente','user'],['check','Comprobar registro','list'],['review','Vista de Reuma','file']].map(([v,l,g])=>'<button class="nx-shell__enlace" data-do="'+v+'">'+icon(g)+l+'</button>').join('')+'</div></div>'
 let n=issues().length
 $('barText').innerHTML='<b>DEMO-'+p[0]+' · '+(n?n+' comprobaciones pendientes':'Registro completo')+'</b><br><small>'+Object.keys(needs()).length+' actuaciones de continuidad · '+(on()?'Contacto educativo':s.estado?'Gestión':'Borrador')+'</small>'
 if(anchor){let b=Array.from(document.querySelectorAll('button,select,input')).find(x=>k?x.dataset.key===k:x.dataset.do===cmd)
 if(b){b.focus({preventScroll:true});scrollBy(0,b.getBoundingClientRect().top-pos)}}
}
function check(arr=issues()){
 openModal(arr.length?'Revisar antes de copiar':'Registro completo',arr.length?arr.map(([n,t])=>'<p class="mt">'+act('jump:'+n,steps[n],'secundario')+' '+e(t)+'</p>').join(''):strip('Puedes revisar el resumen y copiar una única fila de prueba.'),act('close','Volver al formulario','secundario'))
}
function rowData(){
 let t=needs(),z=s.educacion,r=oldRef(),obj={version:'ENF-03.5',contacto:'EDU-'+p[0]+'-'+s.fecha+'-'+s.hora.replace(':',''),fecha:s.fecha,hora:s.hora,profesional:'DEMO 01',centro:p[3],cip:'DEMO-'+p[0],solicitud:p[4],tratamiento_solicitado:p[5],identidad:s.identidad,canal:s.canal,clase:on()?'Contacto educativo':'Gestión',estado:s.estado,motivo:s.motivo||'',previo:r?.id||'',otros_previos_sin_revisar:previous?.otros||[],objetivo_previo:r?.motivo||'',verificacion:on()?s.anterior||'':'',tipo:on()?s.tipo:'',destinatario:on()?s.para:'',autorizacion:on()?s.permiso||'':'',bloque:on()?s.bloque:'',objetivos:on()?s.objetivos:[],educacion:edu()?z:null,tecnica:tech()?s.practicas:[],continuidad:Object.keys(t).map(k=>({vinculo:k,asunto:t[k],...s.planes[k]})),aviso:s.aviso,comunicacion:s.aviso==='Solo resumen'?null:s.comunicacion,observacion:s.nota||'',procedencia:origin?'Vigilancia · REU-046':'Sesión de prueba'}
 return Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,v==null?'':typeof v==='object'?JSON.stringify(v):String(v).replace(/[\r\n\t]/g,' ').replace(/^(?=\s*[=+@-])/,"'")]))
}
function summary(){
 let z=s.educacion,a=[fmt(s.fecha)+' · '+s.hora+' · Enfermería de Reuma · DEMO-'+p[0]+(p[4]?' · '+p[4]:'')],t=needs()
 a.push(s.canal+' · '+s.estado+(s.motivo?' · '+s.motivo:''))
 if(!on())a.push('Gestión sin intervención educativa.')
 if(on()){
 a.push(s.tipo+' · '+s.para+' · '+s.objetivos.join(', '))
 if(oldRef())a.push('Objetivo previo · '+oldRef().motivo+' · '+s.anterior)
 if(edu()){
 a.push('Educación · '+z.metodos.join(', '),'Recursos · '+z.material.join(', '))
 for(let t of z.temas)a.push(t+' · '+people().map(b=>b+' — '+z.respuestas[t][b]).join(' / '))
 a.push('Dudas · '+z.duda+' · Refuerzo educativo · '+z.refuerzo)
 }
 if(tech())for(let x of s.practicas)a.push([x.persona,x.dispositivo,x.material,'Demostración — '+x.demo,'Práctica observada — '+x.observada,x.causa,x.autonomia?'Autonomía — '+x.autonomia:'Autonomía no valorada',x.dificultad?.join(', '),x.adaptacion?.join(', '),'Refuerzo — '+x.refuerzo].filter(Boolean).join(' · '))
 }
 if(previous?.otros?.length)a.push('Del contacto anterior · sin revisar aquí',...previous.otros);if(s.nota)a.push('Observación · '+s.nota)
 let c=s.comunicacion,follow=Object.entries(t).map(([k,l])=>{let x=s.planes[k];return l+' · '+x.accion+' · '+x.responsable+' · Aceptación '+x.acepta.toLowerCase()+' · '+x.estado+(x.cita?' '+fmt(x.cita):'')+' · Revisar '+fmt(x.revision)})
 let msg=s.aviso==='Solo resumen'?'Sin solicitud adicional en este contacto.':s.aviso+' · '+c.destino+' · '+c.motivo+' · '+c.estado+'. Revisa la respuesta '+c.responsable+' el '+fmt(c.revision)+'.'
 return [msg,follow.join('\n')||'Sin refuerzo programado en este contacto.',a.join('\n')]
}
function review(){
 if(issues().length)return check()
 let [msg,next,done]=summary(),r=rowData()
 preview=done+'\nContinuidad\n'+next+'\nCoordinación\n'+msg
 openModal('Vista de Reuma · DEMO-'+p[0],'<h3>Coordinación y valoración</h3><div class="report">'+e(msg)+'</div><h3>En seguimiento</h3><div class="note">'+e(next)+'</div><h3>Actuación registrada</h3><div class="note">'+e(done)+'</div>'+strip('La práctica y la educación no acreditan la primera administración. Sin envío ni escritura en la historia.')+'<details><summary>Ver fila de prueba · '+Object.keys(r).length+' campos</summary><div class="note">'+Object.entries(r).map(([k,v])=>e(k)+' · '+e(v||'—')).join('\n')+'</div></details>'+(!previous&&!origin&&on()&&r.continuidad!=='[]'?strip('Puedes abrir un segundo contacto ficticio. Se conservará una copia del primero durante esta sesión.')+act('follow','Simular refuerzo','secundario'):''),act('note','Copiar nota','secundario')+act('headers','Copiar cabeceras','secundario')+act('excel','Copiar fila para Excel','principal'))
}
function change(k,v,b){
 if(get(k)===v)return
 let drop=(a,ks)=>ks.split(' ').forEach(f=>delete a[f])
 if(k==='estado'&&s.estado&&on()!==status.slice(0,2).includes(v)){
 if(!confirm('El cambio entre gestión y sesión retirará los datos de intervención y los planes. ¿Continuar?'))return render()
 let {fecha,hora,canal,identidad}=s;s={...make(id),fecha,hora,canal,identidad}
 }
 if(k==='estado')delete s.motivo
 if(k==='canal'&&v==='Teléfono'&&s.practicas.some(x=>x.observada==='Sí'||x.demo==='Sí')){
 if(!confirm('La llamada no admite observación directa. Se retirará la práctica observada y su valoración. ¿Continuar?'))return render()
 for(let x of s.practicas){if(x.observada==='Sí')drop(x,'observada autonomia dificultad adaptacion');if(x.demo==='Sí')delete x.demo}
 }
 if(k==='para'&&s.para){
 if(!confirm('Se reiniciarán las valoraciones por persona, las prácticas y los planes. ¿Continuar?'))return render()
 s.educacion.respuestas=Object.fromEntries(s.educacion.temas.map(t=>[t,{}]));s.practicas=[];s.planes={};delete s.permiso
 }
 if(k==='bloque'&&s.bloque){
 if(!confirm('Se retirarán los datos de los bloques que dejen de aplicar y se revisarán los planes. ¿Continuar?'))return render()
 if(v===scope[1])s.practicas=[]
 if(v===scope[2])s.educacion={temas:[],respuestas:{}}
 s.planes={}
 }
 if(k.endsWith('.persona')||k.endsWith('.dispositivo')){
 let i=k.split('.')[1],x=s.practicas[i]
 if(x[k.split('.')[2]]){
 if(!confirm('Cambiar la persona o el dispositivo borra la valoración de esta ficha. ¿Continuar?'))return render()
 s.practicas[i]={persona:x.persona,dispositivo:x.dispositivo};delete s.planes['p'+i]
 }}
 set(k,v)
 if(k==='educacion.temas')s.educacion.respuestas=Object.fromEntries(v.map(t=>[t,s.educacion.respuestas[t]||{}]))
 if(k==='aviso'&&v==='Solo resumen')s.comunicacion={}
 if(k.startsWith('practicas.')){
 let x=s.practicas[k.split('.')[1]]
 if(k.endsWith('.observada'))drop(x,v==='Sí'?'causa':'autonomia dificultad adaptacion')
 if(k.endsWith('.dificultad')&&!v.some(y=>y!==difficulties[7]))delete x.adaptacion
 }
 if(k.startsWith('planes.')){
 let x=s.planes[k.split('.')[1]]
 if(k.endsWith('.estado')&&v!=='Cita acordada')delete x.cita
 if(k.endsWith('.responsable'))delete x.acepta
 }
 if(tech()&&!s.practicas.length&&people().length)s.practicas=people().map(persona=>({persona}))
 for(let i in s.planes)if(!needs()[i])delete s.planes[i]
 dirty=true
 if(['time','date','text'].includes(b?.type)){let n=issues().length;$('barText').innerHTML='<b>DEMO-'+p[0]+' · '+(n?n+' comprobaciones pendientes':'Registro completo')+'</b><br><small>'+Object.keys(needs()).length+' actuaciones de continuidad</small>';return}
 render(b)
}
function fill(){
 if((dirty||origin)&&!confirm('¿Sustituir el borrador por el ejemplo independiente?'))return
 let follow=previous
 if(!follow)init(id)

 if(follow){s={...make(id),fecha:s.fecha,hora:'11:00',tipo:'Refuerzo',anterior:'Verificado',canal:'Presencial',estado:'Realizada',identidad:'Comprobada',para:follow.persona||who[0],objetivos:[follow.device?goals[2]:goals[5]],bloque:follow.device?scope[2]:scope[1],aviso:'Solo resumen'}
 if(people().includes(who[1]))s.permiso='Confirmada'
 if(follow.device)s.practicas=[{persona:s.para,dispositivo:follow.device,material:support[0],demo:'Sí',observada:'Sí',autonomia:aut[0],dificultad:[difficulties[7]],refuerzo:'No'}]
 else {let temas=follow.temas?.length?follow.temas:['Autocuidado'];s.educacion={temas,respuestas:Object.fromEntries(temas.map(t=>[t,Object.fromEntries(people().map(b=>[b,under[0]]))])),material:[resources[4]],metodos:[methods[4]],duda:'Ninguna referida',refuerzo:'No'}}
 if(follow.device===devices[3]){s.practicas[0].dispositivo='Pluma';s.anterior='Parcial'}
 }else{
 Object.assign(s,{identidad:'Comprobada',estado:id===3?'Aplazada':'Realizada',aviso:id===3?'Coordinar atención':'Solo resumen'})
 if(id===3){s.motivo='Sin disponibilidad';s.comunicacion={destino:teams[3],motivo:'Cita de formación',estado:'Preparada',responsable:teams[0],revision:'2026-12-29'}}
 else{
 s.para=id===0?'Ambos':id===5?who[1]:who[0];if(id===0||id===5)s.permiso='Confirmada'
 s.bloque=id===1?scope[2]:[0,2].includes(id)?scope[0]:scope[1]
 s.tipo=types[[0,1,1,0,3,2][id]];s.objetivos=[[goals[0],goals[1]],[goals[2]],[goals[5]],[],[goals[3],goals[4]],[goals[5]]][id]
 if(oldRef())s.anterior=id===1?'Verificado':'Parcial'
 if(edu()){
 let temas=[['Administración','Conservación','Vías de contacto'],[],['Actividad y ergonomía','Autocuidado'],[],['Fotoprotección','Autocuidado','Vías de contacto'],['Salud oral','Salud ocular']][id]
 s.educacion={temas,metodos:[methods[0],methods[4]],material:[resources[id===5?2:0]],respuestas:Object.fromEntries(temas.map((t,i)=>[t,Object.fromEntries(people().map((b,j)=>[b,!i&&!j&&[0,2,5].includes(id)?under[1]:under[0]]))])),duda:id===5?'Autocuidados':'Ninguna referida',refuerzo:[0,2,5].includes(id)?'Sí':'No'}
 }
 if(tech())s.practicas=people().map((persona,j)=>id===2?{persona,dispositivo:devices[3],material:support[4],demo:'No',observada:'No',causa:'Contacto telefónico',refuerzo:'Por valorar'}:{persona,dispositivo:devices[0],material:support[0],demo:'Sí',observada:'Sí',autonomia:!id&&!j?aut[1]:aut[0],dificultad:[!id&&!j?difficulties[0]:difficulties[7]],...(!id&&!j?{adaptacion:['Repetir con apoyo']} :{}),refuerzo:!id&&!j?'Sí':'No'})
 }}
 for(let k in needs())s.planes[k]={accion:k==='gestion'?actions[4]:k==='educacion'?actions[2]:actions[0],responsable:teams[0],estado:id===3?'Por concertar':'Cita acordada',revision:'2026-12-30',...(id===3?{}:{cita:'2027-01-05'}),acepta:id===3?'Pendiente':'Confirmada'}
 active=0;dirty=true;$('notice').textContent='Ejemplo cargado. Revisa los apartados o abre la vista de Reuma.';render();scrollTo(0,0)
}
function go(n){active=n;render();$('workspace').scrollIntoView()}
function showPrior(){
 openModal('Contacto anterior · '+previous.id,'<div class="note">'+e(previous.text)+'</div>'+strip('Resumen de solo lectura de la sesión simulada. La copia de Excel corresponde al contacto que tengas abierto.'))
}
function follow(){
 if(issues().length)return check()
 let keys=Object.keys(needs()),k=keys[0]
 openModal('Elegir qué retomar',strip('Este ejemplo crea un contacto para una sola actuación. Las demás se conservan en el resumen anterior.')+keys.map(k=>'<p class="mt">'+act('continue:'+k,needs()[k]+' · '+s.planes[k].accion,'secundario')+'</p>').join(''))
}
function simulate(k){window.registroClave=parent.clave();
 let x=s.planes[k],pr=k.startsWith('p')?s.practicas[+k.slice(1)]:null
 previous={id:rowData().contacto,fecha:s.fecha,motivo:needs()[k]+' · '+x.accion,cita:x.cita,text:preview,persona:pr?.persona||s.para,device:pr?.dispositivo,temas:pr?[]:s.educacion.temas.filter(t=>people().some(b=>s.educacion.respuestas[t]?.[b]!==under[0])),otros:Object.entries(needs()).filter(([a])=>a!==k).map(([a,l])=>l+' · '+s.planes[a].accion+' · '+s.planes[a].responsable+' · Revisar '+fmt(s.planes[a].revision))}
 let d=new Date(s.fecha+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+1)
 let fecha=x.cita>s.fecha?x.cita:x.revision>s.fecha?x.revision:d.toISOString().slice(0,10)
 s={...make(id),fecha,tipo:'Refuerzo',estado:'Realizada',canal:'',hora:''};$('fechaVisita').value=fecha;$('compact').innerHTML='<b>'+e(p[4]||'Sin solicitud')+'</b> · '+fmt(fecha)+' · Segundo contacto simulado'
 $('notice').textContent='Nuevo contacto de prueba. Confirma la identidad y vuelve a valorar el objetivo.';$('dlg').close();active=0;render();scrollTo(0,0)
}
const sure=()=>!dirty||confirm('Se perderá el borrador de educación y el contacto simulado anterior, si existe. ¿Continuar?')
document.addEventListener('click',ev=>{
 let b=ev.target.closest('button[data-do]');if(!b)return
 let [cmd,k,v]=b.dataset.do.split(':')
 switch(cmd){
 case 'top':scrollTo(0,0);break
 case 'reset':if(sure())init(id);break
 case 'fold':expanded=!expanded;fold();break
 case 'fill':fill();break
 case 'step':go(+k);break
 case 'next':{let a=issues().filter(x=>x[0]===active);if(a.length)check(a);else go(visible()[visible().indexOf(active)+1]);break}
 case 'pick':change(k,v,b);break
 case 'multi':{let a=get(k)||[],n=a.includes(v)?a.filter(y=>y!==v):[...a,v];for(let z of ['Ninguno','Ninguna observada','Pendiente'])if(n.includes(z))n=v===z?[v]:n.filter(y=>y!==z);change(k,n,b);break}
 case 'blank':for(let t of s.educacion.temas)s.educacion.respuestas[t][k]||=under[3];dirty=true;render(b);break
 case 'add':s.practicas.push({persona:people().length===1?people()[0]:''});dirty=true;render();Array.from(document.querySelectorAll('.plan')).at(-1)?.scrollIntoView();break
 case 'remove':if(confirm('¿Retirar la ficha y su plan asociado?')){s.practicas.splice(+k,1);delete s.planes['p'+k];for(let i=+k;i<s.practicas.length;i++){if(s.planes['p'+(i+1)])s.planes['p'+i]=s.planes['p'+(i+1)];delete s.planes['p'+(i+1)]}dirty=true;render()}break
 case 'review':review();break
 case 'check':check();break
 case 'jump':$('dlg').close();go(+k);break
 case 'excel':copy();break
 case 'headers':copy('headers');break
 case 'note':copy(true);break
 case 'follow':follow();break
 case 'continue':simulate(k);break
 case 'previous':showPrior();break
 case 'source':openModal('Vigilancia · lectura de origen',strip('Copia de consulta. La comprensión global se conserva aquí. Las respuestas por tema requieren comprobación propia.')+'<div class="note">'+Object.entries(JSON.parse(origin).start).map(([k,v])=>e(({valid:'Validación FH',validDate:'Fecha de validación',validSource:'Fuente de validación',disp:'Dispensación',dispDate:'Fecha de dispensación',dispSource:'Fuente de dispensación',first:'Primera administración',firstDate:'Fecha de administración',firstSource:'Fuente de administración',confirmed:'Confirmación',by:'Profesional o persona',site:'Lugar',reason:'Motivo',training:'Formación',recipient:'Destinatario',method:'Método',material:'Material',topics:'Contenidos',understand:'Comprensión global',device:'Dispositivo',demo:'Demostración',practice:'Práctica',learner:'Aprendiz',simulation:'Recurso de práctica',autonomy:'Autonomía',difficulty:'Dificultad',reinforce:'Refuerzo',next:'Próximo paso',booking:'Coordinación de citas',route:'Lugar previsto',visit:'Cita',appointment:'Fecha',team:'Equipo'})[k]||k)+' · '+e(v)).join('\n')+'</div>');break
 case 'back':parent.cambiar(3);break
 case 'about':openModal('Educación, técnica y refuerzo', '<p>Elige un caso y pulsa «Completar ejemplo» o registra la sesión desde cero. Elige «Solo educación» para abordar autocuidados sin dispositivo.</p>'+strip('En Mérida puedes abrir Vigilancia e inicio, elegir Inicio y técnica, completar el ejemplo y pulsar Abrir educación y técnica. Se recupera una copia con la misma solicitud. La formación detallada se registra una sola vez en Educación. No pegues ambos ejemplos como si fuesen un único contacto.')+'<h3>Qué se conserva</h3><p class="mt">Cada sesión genera una fila de prueba con bloques JSON. Una práctica por aprendiz y dispositivo, comprensión por contenido y tareas separadas. Al simular el refuerzo, copia primero la sesión inicial si quieres conservar su fila. Recargar elimina los borradores.</p>'+strip('ENF-02 · B26 y B27, I43–I48. Manual v5 · capítulos 5 y 7, anexo 4.3. Materiales y casos simulados. Sin protocolos ni pautas de administración. No apto para uso asistencial.'));break
 case 'close':$('dlg').close();break
 }
})
document.addEventListener('change',ev=>{
 let b=ev.target,k=b.dataset.key
 if(b.id==='case'){if(sure())init(+b.value);else b.value=id;return}
 if(k)change(k,b.value,b)
})
$('case').innerHTML=casos.map((x,j)=>option(String(j),x[3]+' · '+x[6],'')).join('');$('iconuser').innerHTML=icon('user')
window.elegir=(n,d)=>{if(n===id&&d===origin)return true;if(!sure())return false;init(n,d);return true}
window.alVolver=()=>{if(origin)render()}
if(window.name==='vinculada'){ const cab=parent.cabeceraEnlace()
 casos.push([cab.paciente.slice(5),cab.patologia||'Reuma',cab.patologia,cab.centro,cab.modulo===3?cab.datos.solicitud_id:'',cab.modulo===3&&cab.datos.solicitud_id?cab.datos.tratamiento:'','Sesión vinculada','Completa solo la educación o la técnica realizada en este contacto.'])
 $('case').add(new Option('Mismo contacto · '+cab.paciente,String(casos.length-1)))
 init(casos.length-1)
 Object.assign(s,{fecha:cab.fecha,hora:cab.hora,canal:cab.canal,identidad:'Comprobada'})
 $('fechaVisita').value=cab.fecha
 render()
 let css=document.createElement('style');css.textContent='[data-do="fill"],[data-do="follow"],[data-do="reset"],[data-do="excel"],[data-do="headers"],[data-do="pick:estado:Aplazada"],[data-do="pick:estado:Sin contacto"],#btnEstructurarCSV,#case,.workspaceMenu{display:none!important}'
 document.head.append(css)
 const block=()=>document.querySelectorAll('[data-key="identidad"],[data-key="canal"],[data-key="hora"]').forEach(x=>{if(!x.disabled)x.disabled=true})
 new MutationObserver(block).observe($('form'),{childList:true,subtree:true});block()
} else {
 init(...(parent.pendiente||[0,null]));parent.pendiente=null
}
