const screens=[
  "comun.html?v=ccd6c456b412",
  "preconsulta.html?v=be7c26acf788",
  "seguimiento.html?v=82ba7f53a4fb",
  "vigilancia.html?v=2389de1af65c",
  "educacion.html?v=1deffdc6bacd",
  "inicio.html?v=ff0508a1c47e",
  "demanda.html?v=92a2cf6bc6db"
],labels=["Registro común", "Preconsulta y PROs", "Seguimiento", "Vigilancia e inicio", "Educación y técnica", "Inicio", "Demanda y coordinación"];
// Mantener la pantalla visible hasta que el destino tenga sus estilos y scripts.
// Los formularios conservan su propio borrador durante la sesión.
const cargados=new WeakSet();
let destino=null, precargando=false;
function cargar(i){
 let f=document.getElementById('form'+i);
 if(f)return f;
 f=document.createElement('iframe');f.id='form'+i;f.title=labels[i];f.hidden=true;
 f.addEventListener('load',()=>{
   cargados.add(f);
   if(destino===i&&!enlace)mostrar(i,f);
 },{once:true});
 f.src=screens[i];document.body.appendChild(f);
 return f;
}
function mostrar(i,f){
 destino=null;
 for(const x of document.querySelectorAll('iframe'))x.hidden=x!==f;
 document.title='ReumaNEXus · Enfermería · '+labels[i];
 barra(i);
 if(i===4)f.contentWindow?.alVolver?.();
 f.focus();
 preparar();
}
const cola=[1,0,2,3,6,4];
function preparar(){
 if(precargando)return;
 const i=cola.find(n=>!document.getElementById('form'+n));
 if(i===undefined)return;
 precargando=true;
 const siguiente=()=>{
   if(destino!==null||enlace){precargando=false;setTimeout(preparar,250);return;}
   const f=cargar(i);
   const fin=()=>{precargando=false;preparar();};
   if(cargados.has(f))fin();
   else f.addEventListener('load',fin,{once:true});
 };
 if('requestIdleCallback' in window)requestIdleCallback(siguiente,{timeout:800});
 else setTimeout(siguiente,120);
}
function cambiar(i){
 if(!Number.isInteger(i)||!screens[i]||!permitir(i))return;
 destino=i;
 const f=cargar(i);
 if(cargados.has(f))mostrar(i,f);
 else {
   el('aviso').textContent='Abriendo '+labels[i]+'…';
   el('anadir').disabled=true;
 }
}

function origen(){return document.getElementById('form3')?.contentWindow?.fuente?.()||null}
function abrir(n,info=null){
 let f=document.getElementById('form4')
 if(f?.contentWindow?.elegir){if(f.contentWindow.elegir(n,info))cambiar(4)}
 else {window.pendiente=[n,info];cambiar(4)}
}
const el=x=>document.getElementById(x),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const reg=[],uid=()=>Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join(''),clave=()=> 'C-'+uid()
let vista=5,enlace=null
function barra(i) {
    vista = i;
    const frame = el(enlace ? 'vinculo' : 'form' + i);
    const button = el('anadir');
    const aviso = el('aviso');
    button.hidden = i === 5;
    button.textContent = enlace ? 'Añadir sesión' : 'Incorporar al contacto';
    el('hist').textContent = enlace ? 'Cancelar sesión' : 'Contactos (' + reg.length + ')';
    el('info').hidden = !!enlace;
    el('fichas').hidden = !!enlace || !el('fichas').onclick;
    const message = enlace
        ? [enlace.paciente, enlace.centro, enlace.hora, 'Sesión vinculada'].join(' · ')
        : 'Solo datos ficticios · Al recargar se pierde la sesión';
    aviso.textContent = message;
    button.disabled = true;
    if (i === 5) return;
    // Un clic rápido no debe perderse mientras el formulario inicializa su adaptador.
    const ready = () => {
        if (!frame.isConnected || frame.hidden) return;
        button.disabled = typeof frame.contentWindow?.capturar !== 'function';
        aviso.textContent = button.disabled ? 'Comprueba la carga del formulario.' : message;
    };
    if (typeof frame.contentWindow?.capturar === 'function') ready();
    else {
        aviso.textContent = 'Cargando formulario…';
        frame.addEventListener('load', ready, {once: true});
    }
}
function permitir(i){
 if(enlace){if(!confirm('¿Descartar la sesión educativa en curso?'))return false;finEnlace()}
 return true
}
function ventana(t,h){el('tit').textContent=t;el('contenido').innerHTML=h;let d=el('panel');if(!d.open)d.showModal();d.scrollTop=0}
function guia(){
 ventana('Cómo probar el contacto compartido','<div class="band">Prueba con datos ficticios. El trabajo vive en esta pestaña hasta recargar. No se envían mensajes ni se actualizan libros.</div><ol><li>Abre Preconsulta y PROs desde el menú lateral, pulsa «Cargar respuestas de ejemplo» e «Incorporar al contacto».</li><li>Revisa las mediciones y selecciona «Añadir educación o técnica». La sesión conserva la ficha de origen. Completa la intervención y pulsa «Añadir sesión».</li><li>Revisa los resultados por asunto. Puedes vincular un seguimiento a una toma o añadir una tarea de coordinación. Registra el relevo solo cuando haya evidencia.</li><li>En Ficha longitudinal puedes abrir cinco historias ficticias. Para vincular una preconsulta, revisa el encargo en el resumen y confirma el vínculo. Una rectificación exige volver a comprobarlo.</li><li>Desde Contactos puedes consultar las versiones incorporadas y descargar el JSON de prueba. Los botones Excel de cada formulario solo copian su fila individual.</li></ol><p>Si modificas la ficha de origen, vuelve a incorporarla. Los cambios no actualizan automáticamente una versión ya registrada. No se mezclan casos por coincidencia de CIP. Para otro contacto inicia un caso nuevo o reinicia el formulario.</p><details><summary>Contrato ENF-04.1 · Propuesta</summary>Una cabecera de contacto, varias actuaciones con identificador propio, resultados por bloque, referencias de medición y tareas. El emisor conserva la autoría. La clave de lectura es contacto y versión. Una versión repetida con contenido distinto exige conciliación. Reuma y Farmacia solo reciben una proyección al importar una fuente verificada. No se ha conectado ningún libro.</details> <details><summary>Qué se compartiría y qué queda pendiente</summary> <h3>01 · Enfermería</h3>Una fila por contacto y versión en un libro de prueba independiente. Columnas propuestas para centro, paciente seudonimizado, episodio, contacto, versión, autor, fecha, hora, canal y estado del vínculo. Mantener las actuaciones, mediciones, tareas e hitos en tablas relacionadas por identificador. El JSON descargable permite revisar el conjunto. No pegarlo entero en una celda. <h3>02 · Reumatología</h3>Lectura de la última versión conciliada por contacto, con procedencia y fecha de cada fuente, instrumentos y respuestas originales, tareas y peticiones de valoración. Si dos versiones iguales difieren, detener la incorporación. Si la identidad es dudosa, apartar el registro. Distinguir hora de recogida y hora de consulta. <h3>03 · Farmacia Hospitalaria</h3>Compartir solo la parte pertinente a la solicitud vinculada y las tareas dirigidas a Farmacia. No equiparar solicitud, conformidad, dispensación, entrenamiento y administración. No trasladar respuestas o episodios sin vínculo verificado. <h3>04 · Límites</h3>El registro de cada formulario queda como fuente. Los cambios de tarea se leen en la actuación correspondiente. No se sobrescriben las filas antiguas. Faltan importación, validación de versiones entre puestos y sincronización. Una descarga no garantiza entrega ni guardado clínico.</details>')
}
function cabeceraEnlace(){return {...enlace,datos:reg.find(x=>x.contacto.id===enlace.id).actos[0].datos}}
function finEnlace(){
 el('vinculo')?.remove();enlace=null
 const origen=el('form'+vista);origen.inert=false;origen.hidden=false;barra(vista);preparar()
}
function educar(j){
 destino=null;enlace=reg[j].contacto;el('panel').close()
 let f=document.createElement('iframe');f.name='vinculada';f.id='vinculo';f.title='Educación del mismo contacto';f.src=screens[4]
 const origen=el('form'+vista);origen.inert=true;f.hidden=true;
 f.addEventListener('load',()=>{
   if(!enlace||!f.isConnected)return;
   origen.hidden=true;f.hidden=false;barra(vista);f.focus();
 },{once:true});
 document.body.appendChild(f);barra(vista);el('anadir').disabled=true;
}
function listar(){
 if(destino!==null){destino=null;barra(vista);preparar()}
 if(enlace){if(confirm('¿Descartar la sesión educativa sin incorporar?'))finEnlace();return}
 ventana('Contactos de esta sesión','<p class="muted">Solo versiones incorporadas · No incluye cambios posteriores del formulario. Se borran al recargar.</p>'+(reg.length?reg.map(({contacto:c,actos,version},j)=>'<div class="item line"><div><b>'+cab(c)+'</b><br>'+esc(labels[c.modulo])+' · '+actos.length+' actuaciones · v'+version+' · '+c.id.slice(-8)+'</div><button onclick="ver('+j+')">Ver contacto</button></div>').reverse().join(''):'<div class="band">Completa un formulario y pulsa «Incorporar al contacto» para iniciar el registro.</div><button onclick="guia()">Ver el recorrido</button>'))
}
function cab(c){return [c.paciente||'Sin vincular',c.centro,c.episodio,c.fecha,c.hora,c.canal].filter(Boolean).map(esc).join(' · ')}
function acto(a){
 let key='A-'+uid(),tareas=[]
 let resultados=a.resultados.map((x,k)=>{
 let resultado={id:key+'-R'+k,tema:x.tema,resultado:x.resultado,detalle:x.detalle}
 if(x.tarea){let q=x.tarea;tareas.push({id:key+'-T'+k,resultado_id:resultado.id,accion:q.accion||q.action||q.pregunta||q.question||x.tema,titular:q.responsable||q.owner||q.titular||'Por confirmar',plazo:q.revision||q.date||q.fecha||q.hito||q.when||'',fuente:q,estado:'Abierta',historial:[]})}
 return resultado})
 return {id:key,formulario:labels[a.modulo],resultados,mediciones:a.medidas.map((m,k)=>({id:key+'-M'+k,instrumento:m.instrumento,referencia:m.ref||m.medicionId||null,hora:m.horaOrigen||m.hora||null,valor:m.total??m.resultado??null,estado:m.estado||'',origen:m.origen})),tareas,datos:a.datos}
}
function registrar(){
 let f=el(enlace?'vinculo':'form'+vista)?.contentWindow
 if(!f?.capturar)return
 let a=f.capturar();if(!a)return
 if(enlace){
 let j=reg.findIndex(x=>x.contacto.id===enlace.id),r=reg[j]
 if(!r||!['Realizada','Parcial'].includes(a.datos.estado))return ventana('Sesión del mismo contacto','Para registrar una gestión sin contacto o un aplazamiento, cancela esta sesión y abre Educación de forma independiente.');if(!r||a.paciente!==enlace.paciente||a.centro!==enlace.centro||a.fecha!==enlace.fecha||a.hora!==enlace.hora||a.canal!==enlace.canal||a.modulo!==4)return ventana('Revisar el vínculo','El contexto ha cambiado. Cancela la sesión y vuelve a abrirla desde el contacto.')
 r.actos.push(acto(a));r.version++;finEnlace();ver(j);return
 }
 let j=reg.findIndex(x=>x.contacto.id===a.id)
 if(j>=0){
 let r=reg[j]
 if(JSON.stringify(r.actos[0].datos)===JSON.stringify(a.datos))return ver(j)
 if(r.actos.length>1||r.actos.some(a=>a.tareas.some(t=>t.historial.length)))return ventana('Hay actuaciones vinculadas','El registro incorporado se conserva. No se puede sustituir su origen con actuaciones o cambios posteriores. Revisa la versión previa antes de abrir otro contacto.<p><button onclick="ver('+j+')">Ver versión incorporada</button></p>')
 if(!confirm('¿Rectificar el único acto de este contacto? Se conserva la versión previa.'))return
 }
 let {datos,medidas,resultados,...contacto}=a
 if(j>=0&&['paciente','centro','episodio','fecha'].some(k=>reg[j].contacto[k]!==a[k]))return ventana('Origen diferente','Inicia un contacto nuevo. No se ha cambiado el anterior.')
 let r={contrato:'ENF-04.1-demo',version:j<0?1:reg[j].version+1,contacto,actos:[acto(a)],previas:j<0?[]:[reg[j]]}
 if(j<0)j=reg.length;reg[j]=r;barra(vista);ver(j)
}
function ver(j){
 let r=reg[j],c=r.contacto,n=0,all=r.actos.flatMap(a=>a.mediciones)
 let body=r.actos.map((a,i)=>'<h3>'+esc(a.formulario)+'</h3>'+a.resultados.map(z=>'<div class="item"><b>'+esc(z.tema)+'</b> · '+esc(z.resultado)+'<div class="muted">'+esc(z.detalle)+'</div></div>').join('')+(a.mediciones.length?'<details><summary>Procedencia y hora de las mediciones</summary>'+a.mediciones.map(m=>'<div>'+esc(m.instrumento)+' · '+esc(m.hora||'Hora sin documentar')+' · '+esc(m.referencia||m.id)+'</div>').join('')+'</details>':'')+a.tareas.map((t,k)=>{
 n+=t.estado!=='Cerrada'
 return '<div class="band"><div class="line"><strong>'+esc(t.estado)+' · '+esc(t.accion)+'</strong>'+(t.estado!=='Cerrada'?'<button onclick="gestionar('+[j,i,k]+')">Actualizar tarea</button>':'')+'</div>'+esc(t.titular)+' · '+esc(t.plazo||'Sin plazo')+t.historial.map(h=>'<div>'+esc([h.evento,h.fecha,h.hora,h.equipo,h.evidencia].join(' · '))+'</div>').join('')+'</div>'
 }).join('')).join('')
 ventana('Resumen para Reuma','<div class="band"><b>'+cab(c)+'</b><br>'+esc(c.autor)+' · '+c.id.slice(-8)+' · v'+r.version+' · '+r.actos.length+' actuaciones · '+n+(n===1?' tarea abierta':' tareas abiertas')+'</div><div class="line">'+(c.admiteEducacion&&c.modulo!==4&&!r.actos.some(a=>a.formulario===labels[4])?'<button class="primary" id="educar" onclick="educar('+j+')">Añadir educación o técnica</button>':'')+(c.paciente?'<button id="vincular" onclick="agregar('+j+')">Seguimiento o coordinación</button>':'')+'<button onclick="descargar('+j+')">Descargar JSON</button><button data-ficha="revisar" data-pos="'+j+'">Ficha longitudinal</button></div>'+body+'<details><summary>Registro completo y trazabilidad</summary><pre>'+esc(JSON.stringify(r,null,2))+'</pre></details><div class="muted">Versión de prueba · Los estados corresponden a este registro. Sin envío a Reuma ni a Farmacia. Las filas originales quedan como evidencia de origen.</div>')
}
function descargar(j){
 const r=reg[j],a=document.createElement('a');a.download=r.contacto.id+'-v'+r.version+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(r,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
function sel(k,l,items){
 return '<label>'+l+'<select name="'+k+'" required><option value="">Selecciona…</option>'+items.map(x=>'<option>'+esc(x)+'</option>').join('')+'</select></label>'
}
const equipos=['Enfermería de Reuma','Reumatología','Farmacia Hospitalaria','Preventiva','Hospital de Día','Admisión']
function agregar(j){
 let r=reg[j],ms=r.actos.flatMap(a=>a.mediciones)
 ventana('Nueva actuación · '+r.contacto.paciente,'<p>'+cab(r.contacto)+'</p><p>Para un asunto nuevo. Si existe una tarea, actualízala en el resumen. Una referencia no crea una medición. Registra las incidencias clínicas en Demanda.</p><form id="nueva">'+sel('tipo','Intervención',['Seguimiento','Coordinación'])+sel('objeto','Asunto',['Revisión de resultados','Cita','Acceso a tratamiento','Refuerzo pendiente','Informe pendiente'])+'<label>Medición de origen<select name="med"><option value="">Sin medición asociada</option>'+ms.map(m=>'<option value="'+m.id+'">'+esc(m.instrumento+' · '+(m.hora||'sin hora')+' · '+(m.valor??m.estado))+'</option>').join('')+'</select></label>'+sel('accion','Próximo paso',['Recontactar','Comprobar cita','Revisar informe','Confirmar recepción','Solicitar valoración','Revisar técnica'])+sel('destino','Destinatario',equipos)+'<label>Revisar el<input type="date" name="fecha" min="'+r.contacto.fecha+'" required></label><button class="primary">Añadir pendiente</button></form><p class="muted">Enfermería mantiene la tarea hasta la aceptación del relevo.</p><button onclick="ver('+j+')">Volver</button>')
 el('nueva').onsubmit=e=>{
 e.preventDefault();let d=Object.fromEntries(new FormData(e.target))
 if(r.actos.some(a=>a.datos.objeto===d.objeto&&a.datos.med===d.med&&a.tareas.some(t=>t.estado!=='Cerrada')))return alert('Ya hay una tarea abierta para ese asunto y referencia.')
 let a=acto({modulo:d.tipo==='Seguimiento'?2:6,datos:d,medidas:[],resultados:[{tema:d.objeto,resultado:'En seguimiento',detalle:d.accion+' · '+d.destino+(d.med?' · '+ms.find(m=>m.id===d.med).instrumento:''),tarea:{...d,responsable:equipos[0]}}]})
 a.formulario=d.tipo+(d.tipo==='Seguimiento'?' vinculado':' vinculada')
 r.actos.push(a);r.version++;ver(j)
 }
}
function gestionar(j,i,k){
 let r=reg[j],t=r.actos[i].tareas[k],h=t.historial.at(-1),q=h?.evento==='Relevo solicitado'
 let ops=q?['Relevo aceptado','Relevo rechazado']:['Relevo solicitado','Acción completada']
 ventana('Continuidad de la tarea','<div class="band">'+esc(t.accion)+' · Titular actual · '+esc(t.titular)+(q?' · Relevo a '+esc(h.equipo):'')+'</div><form id="paso">'+sel('evento','Hito',ops)+'<div id="mas"></div><label>Fecha<input type="date" name="fecha" min="'+(h?.fecha||r.contacto.fecha)+'" required></label><label>Hora<input type="time" name="hora" required></label><button class="primary">Registrar hito</button></form><p id="av" role="alert"></p><p>El cierre afecta solo a la tarea. No confirma una decisión clínica ni una dispensación.</p><button onclick="ver('+j+')">Volver</button>')
 el('paso').elements.evento.onchange=e=>{let v=e.target.value;el('mas').innerHTML=v===ops[0]&&!q?sel('equipo','Equipo propuesto',equipos.filter(x=>x!==t.titular)):sel('evidencia','Evidencia ficticia',v==='Acción completada'?['Resultado documentado · DEMO-R1','Actuación verificada · DEMO-R2']:['Respuesta del equipo · DEMO-02','Registro de relevo · DEMO-03'])}
 el('paso').onsubmit=e=>{e.preventDefault();let d=Object.fromEntries(new FormData(e.target))
 if(d.fecha+d.hora<(h?.fecha||r.contacto.fecha)+(h?.hora||r.contacto.hora)){el('av').textContent='El hito no puede ser anterior al registro precedente.';return}
 d.anterior=t.titular;d.equipo=d.equipo||(q?h.equipo:t.titular);d.autor=r.contacto.autor
 if(d.evento==='Relevo aceptado')t.titular=d.equipo
 if(d.evento==='Acción completada')t.estado='Cerrada'
 t.historial.push(d);r.version++;ver(j)}
}
window.clave=clave

import('../modules/nexus/acceso.js?v=644789_73846d').then(({enfermeria}) => {
  enfermeria(el('enfGate'), () => {
    el('enf').hidden = false;
    cambiar(5);
  });
}).catch(() => {
  const volver = document.createElement('a');
  volver.href = '../index.html';
  volver.textContent = 'Volver a NEXus';
  document.body.replaceChildren('No se ha podido abrir el acceso. ', volver);
});

function salir(){
  if(!confirm('¿Volver a NEXus y descartar esta sesión de demostración? Descarga antes los contactos que quieras revisar.'))return
  window.location.replace('../index.html')
}
window.addEventListener('pageshow', event => { if(event.persisted) location.reload() })
