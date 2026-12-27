window.capturar=()=>{
 if(issues().length){check();return}
 const i=moduloEnf,d=rowData(),r=[],medidas=[],parse=x=>typeof x==='string'&&/^[\[{]/.test(x)?JSON.parse(x):x
 const row=Object.fromEntries(Object.entries(d).map(([k,v])=>[k,typeof v==='string'&&/^[\[{]/.test(v)&&(/JSON|detalle|continuidad|practicas|tecnica|educacion|comunicacion|objetivos|otros_previos/.test(k))?parse(v):v]))
 const add=(tema,resultado,tarea=null,detalle='')=>r.push({tema,resultado,tarea,detalle})
 let cip=d.paciente??d.cip??d.id_paciente??d['CIP ficticio']??'',ref=d.encargo||d.solicitud_id||d.preparacion_id||d.solicitud||d.demanda||d.Referencia||d.plan_id||'',dx=d.diagnostico||d.patologia||d.Patología||'',vivo=false
 if(i===0){
 for(let [k,u] of Object.entries(row['Actuaciones JSON'])){
 let c=u.close;add(u.medicion?.texto||u.referenciaCatalogo+' · '+k,c.route,c.route==='Resuelto'?null:c,u.status)
 if(u.medicion||k==='vital'&&u.status!=='No realizada')medidas.push({instrumento:u.data.instrument||'Constantes',origen:k,resultado:u.medicion?.resultado||null,hora:u.data.momento||(k==='vital'?s.hora:null)})
 }
 vivo=d.Tipo==='Atención individual'&&!s.bloques.tec&&!s.bloques.edu
 }
 if(i===1){
 vivo=inVisit()
 if(vivo)for(let t of row.detalle_JSON){
 add(t.instrumento,t.resultado,t.seguimiento||t.valoracion,[t.estado,t.total,t.detalle,t.valoracion?.pregunta].filter(x=>x!=null).join(' · '))
 if(t.medicionId||t.instrumento==='Constantes'&&t.estado==='Completo')medidas.push(t)
 }else add(d.situacion,d.salida,{accion:d.accion||d.valoracion,hito:d.cuando,responsable:'Enfermería de Reuma'})
 }
 if(i===2){
 vivo=inVisit();ref=p[2]
 for(let k of blocks()){let u=row[k+'_JSON'];add(u.bloque,u.resultado,u.tarea,k==='pro'?u.datos.map(m=>[m.instrumento,m.estado,m.total,m.detalle].filter(v=>v!=null).join(' · ')).join(' / '):u.estado);if(k==='pro')medidas.push(...u.datos.filter(m=>m.medicionId))}
 }
 if(i===3){
 vivo=!conflict()&&s.channel==='Presencial'
 add(d.acto,d.decision,null,ref)
 for(let t of row.tareas_JSON)add(t.asunto,t.accepted||'Pendiente',t,t.motivo)
 }
 if(i===4){
 vivo=on()
 add(d.bloque||d.clase,d.estado,null,[d.destinatario,d.aviso,row.educacion?.temas?.join(', ')].filter(Boolean).join(' · '))
 for(let t of row.tecnica)add(t.persona+' · '+t.dispositivo,t.autonomia||'Sin verificar',null,'Práctica observada · '+(t.observada||'sin dato'))
 for(let t of row.continuidad)add(t.asunto,t.estado,t,t.accion)
 }
 if(i===6){
 vivo=real()&&d.resultado==='Atendido'
 for(let t of row.detalle)add(t.tema||d.resultado,t.cierre,t.responsable?{...t.plan,responsable:t.responsable}:null,[t.evento?.alarma,...t.pendientes].filter(Boolean).join(' · '))
 }
 return {id:window.registroClave,centro:d.centro||d.Centro,paciente:cip,episodio:ref,fecha:d.fecha||d.Fecha,hora:d.hora||d.Hora,canal:d.canal??d.Canal??'',autor:'ENF-DEMO-01',patologia:dx,admiteEducacion:!!(vivo&&cip&&['Presencial','Teléfono','Videollamada'].includes(d.canal||d.Canal)),modulo:i,datos:row,resultados:r,medidas}
}
if(moduloEnf===4&&window.name==='vinculada'){
 const cab=parent.cabeceraEnlace()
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
}
