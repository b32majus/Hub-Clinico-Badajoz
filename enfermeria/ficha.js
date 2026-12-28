import '../modules/nexus/piezas/nx-pestanas.js?v=7aced34e83d5';
import {fechaCorta} from '../modules/nexus/fechas.js?v=e166a3871282';
import {historias, antecedentes} from './historias.js?v=dd93d63f6af2';

// En memoria. Un cambio de registro por rectificación invalida el vínculo anterior.
// Los hitos de tarea y las actuaciones añadidas siguen en el mismo objeto.
const enlaces = new WeakMap();
const alias = p => 'DEMO-' + p.codigo;
const filas = (items, render) => items.map(render).join('');
const boton = (texto, accion, i, clase='') =>
  '<button class="'+clase+'" data-ficha="'+accion+'" data-pos="'+i+'">'+esc(texto)+'</button>';
const fecha = c => esc(fechaCorta(c.fecha) || c.fecha) + ' · ' + esc(c.hora);
const principal = el('fichas');
const zona = el('contenido');


function abrir(titulo, html) {
  ventana(titulo, '<div class="longitud">'+html+'</div>');
  el('tit').tabIndex=-1;
  el('tit').focus();
}

function directorio() {
  abrir('Ficha longitudinal', '<p>Elige una historia ficticia de 2026. La primera apertura incorpora ocho antecedentes a Contactos. Los cambios se pierden al recargar.</p>'+
    '<div class="historias">'+filas(historias,(p,i)=>
      '<button data-ficha="abrir" data-pos="'+i+'"><small>'+p.centro+' · '+alias(p)+'</small><b>'+
      p.nombre+'</b><span>'+p.motivo+'</span></button>')+'</div>'+
    '<p class="muted">Los ejemplos no representan protocolos locales. Para añadir un contacto, utiliza el caso correspondiente en Preconsulta o Seguimiento, incorpóralo y revisa el vínculo desde su resumen.</p>');
}

function cargar(p) {
  if(reg.some(r=>enlaces.get(r)===p && r.contacto.id==='H-'+p.codigo+'-0')) return;
  for(const a of antecedentes(p)) {
    const {datos,medidas,resultados,...contacto}=a;
    const r={contrato:'ENF-04.1-demo',version:1,contacto,actos:[acto(a)],previas:[]};
    enlaces.set(r,p);
    reg.push(r);
  }
  barra(vista);
}

function identidadVerificada(r) {
  const d=r.actos[0].datos;
  if(r.contacto.modulo===2) return d.tipo==='A02' && d.ficha==='Comprobada';
  return r.contacto.modulo===1 && d.acto==='A01' && d.identidad==='Comprobada';
}

function compatible(r,p) {
  const c=r.contacto;
  return c.paciente===alias(p) && c.centro===p.centro && c.episodio===p.encargo &&
    c.patologia===p.dx && identidadVerificada(r) &&
    !!c.id && !!c.autor && !!fechaCorta(c.fecha) && !!c.hora &&
    reg.filter(x=>x.contacto.id===c.id).length===1;
}

function revisar(j) {
  const r=reg[j], c=r.contacto, p=historias.find(x=>compatible(r,x));
  if(enlaces.has(r)) return ficha(enlaces.get(r));
  const volver=boton('Volver al contacto','ver',j);
  if(!p) return abrir('Contacto sin vincular','<p>Falta una coincidencia verificada de paciente, centro, patología, encargo, autor o fecha y hora. Se conserva el contacto independiente.</p>'+volver);
  const similares=trayectoria(p).filter(x=>x.c.fecha===c.fecha && x.c.hora===c.hora);
  if(similares.some(x=>x.c.modulo===c.modulo && JSON.stringify(x.r.actos[0].datos)===JSON.stringify(r.actos[0].datos))) {
    return abrir('Posible duplicado','<p>Ya hay una captura idéntica en la ficha. Ambos originales se conservan en Contactos. El segundo queda sin vincular.</p>'+volver);
  }
  const aviso=similares.length?'<p role="alert">Ya hay un contacto a esa hora. Confirma solo si son encuentros distintos.</p>':'';
  abrir('Revisar vínculo','<h3>'+p.nombre+' · '+alias(p)+'</h3><p>'+cab(c)+'</p><p>'+esc(c.autor)+' · v'+r.version+
    '</p>'+aviso+'<p>Comprueba el encargo y la fecha. Se mostrará este contacto junto a los antecedentes ficticios. El original se conserva.</p>'+
    '<div class="line">'+volver+boton('Confirmar vínculo','unir',j,'primary')+'</div>');
}

function trayectoria(p) {
  return reg.map((r,j)=>({r,j,c:r.contacto})).filter(x=>enlaces.get(x.r)===p)
    .sort((a,b)=>(b.c.fecha+b.c.hora).localeCompare(a.c.fecha+a.c.hora)||b.j-a.j);
}

function tarjeta({c,j,r}) {
  const detalle=filas(r.actos,a=>'<b>'+esc(a.formulario)+'</b>'+
    filas(a.resultados,z=>'<p>'+esc(z.tema)+' · '+esc(z.resultado)+' '+esc(z.detalle)+'</p>'));
  return '<article><small>'+fecha(c)+' · '+esc(c.canal||'Canal sin registrar')+'</small>'+detalle+
    '<div class="line"><span class="muted">'+esc(c.autor)+' · '+esc(c.episodio)+' · v'+r.version+
    (r.previas.length?' · Original en trazabilidad':'')+'</span>'+boton('Ver contacto','ver',j)+'</div></article>';
}

function ficha(p) {

  cargar(p);
  const lista=trayectoria(p);
  const actos=lista.flatMap(x=>x.r.actos.map((a,i)=>({...x,a,i})));
  const tareas=actos.flatMap(x=>x.a.tareas.map((t,k)=>({...x,t,k})));
  const abiertas=tareas.filter(x=>x.t.estado!=='Cerrada');
  const episodios=[...new Set(lista.map(x=>x.c.episodio))];
  const pendientesRevision=reg.map((r,j)=>({r,j})).filter(({r})=>!enlaces.has(r) && r.previas.some(a=>enlaces.get(a)===p));
  const aviso=filas(pendientesRevision,({r,j})=>'<div class="band">Rectificación pendiente de vincular · '+fecha(r.contacto)+' '+boton('Revisar versión','revisar',j)+'</div>');
  const resumen=filas(['Tratamiento','Estudio previo','Refuerzo','Incidencia'],tema=>{
    const origen=actos.find(x=>x.a.datos.tema===tema);
    if(!origen) return '';
    return '<section><small>'+tema+'</small><p>'+esc(origen.a.datos.resultado)+'</p>'+
      boton(fechaCorta(origen.c.fecha)+' · '+origen.c.autor,'ver',origen.j,'fuente')+'</section>';
  });
  const pendientes=filas([...abiertas,...tareas.filter(x=>x.t.estado==='Cerrada')],({t,c,j})=>{
    const h=t.historial.at(-1);
    return '<article><small>'+esc(t.estado)+' · '+esc(c.episodio)+'</small><b>'+esc(t.accion)+'</b>'+
      '<p>Titular · '+esc(t.titular)+'<br>Revisión · '+esc(fechaCorta(t.plazo)||t.plazo||'Sin plazo')+'</p>'+
      (h?'<p>'+esc(h.evento)+' · '+esc(h.equipo)+' · '+fecha(h)+'</p>':'')+
      boton('Abrir tarea en su contacto','ver',j)+'</article>';
  });
  const mediciones=actos.flatMap(x=>x.a.mediciones.map(m=>({...x,m})));
  const evolucion=filas([...new Set(mediciones.map(x=>x.m.instrumento))],nombre=>
    '<h3>'+esc(nombre)+'</h3>'+filas(mediciones.filter(x=>x.m.instrumento===nombre).reverse(),({m,c,j})=>
      '<div class="line lectura"><span>'+fecha(c)+'<br><span class="muted">'+esc(c.autor)+'</span></span><b>'+
      esc(m.valor??(m.estado||'Sin resultado'))+'</b>'+boton('Ver origen','ver',j)+'</div>'));
  const recorrido='<label>Episodio<select id="epis"><option value="">Todos los episodios</option>'+
    filas(episodios,e=>'<option>'+esc(e)+'</option>')+'</select></label><div id="recorrido">'+filas(lista,tarjeta)+'</div>';
  const tabs=[
    ['Resumen','<h3>Antecedentes de referencia</h3><div class="resumen">'+resumen+'</div><h3>Último contacto</h3>'+tarjeta(lista[0])],
    ['Historia',recorrido],
    ['Evolución',evolucion+'<h3>Educación y autonomía</h3>'+filas(actos.filter(x=>x.a.formulario===labels[4]),x=>tarjeta({...x,r:{...x.r,actos:[x.a]}}))],
    ['Tareas ('+abiertas.length+')',pendientes||'<p>Sin tareas documentadas.</p>']
  ];
  abrir(p.nombre,'<div class="line"><b>'+alias(p)+' · '+p.centro+'</b>'+boton('Cambiar paciente','lista',0)+'</div>'+
    '<p class="muted">Ejemplo ficticio · '+episodios.length+' episodios · '+lista.length+' contactos · '+actos.length+' actuaciones</p>'+
    aviso+'<nx-pestanas><div role="tablist" aria-label="Ficha de Enfermería">'+filas(tabs,([t],i)=>
      '<button role="tab" id="long'+i+'" aria-selected="'+(!i)+'" aria-controls="vista'+i+'">'+t+'</button>')+
    '</div>'+filas(tabs,([,html],i)=>'<div id="vista'+i+'" role="tabpanel" tabindex="0" aria-labelledby="long'+i+'" '+(i?'hidden':'')+'>'+html+'</div>')+
    '</nx-pestanas><p class="muted">Solo esta sesión. El cierre de una tarea no acredita una decisión terapéutica.</p>');
  el('epis').onchange=e=>{el('recorrido').innerHTML=filas(lista.filter(x=>!e.target.value||x.c.episodio===e.target.value),tarjeta)};
}

principal.hidden=false;
principal.onclick=directorio;
zona.addEventListener('click',event=>{
  const b=event.target.closest('[data-ficha]');
  if(!b||enlace) return;
  const j=Number(b.dataset.pos);
  switch(b.dataset.ficha) {
    case 'lista': return directorio();
    case 'abrir': return ficha(historias[j]);
    case 'ver': return ver(j);
    case 'revisar': return revisar(j);
    case 'unir': {
      const r=reg[j],p=historias.find(x=>compatible(r,x));
      if(!p||enlaces.has(r)) return revisar(j);
      enlaces.set(r,p);

      return ficha(p);
    }
  }
});
