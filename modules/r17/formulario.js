// T3A · Adaptador del formulario al editor T2. Mantener el contrato de TXT y FH.
(function (root) {
'use strict';
const h=root.HubTools, base=h.medicacionUI;
const $=id=>document.getElementById(id);
const activo=()=>root.R17Historia?.activa();
const hoja=()=>String($('diagnosticoPrimario')?.value || '').toUpperCase();
const fecha=()=>$('fechaVisita')?.value || '';
const primera=()=>$('reuMedicacion').dataset.visita==='primera';
const node=(tag,text='',cls='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;return el};
const formato=d=>d?.split('-').reverse().join('/');
const opcion=l=>l.pauta==='OTRO'?l.pautaOtro:root.FarmaciaPautasCatalog.getPautaOptions().find(p=>p.value===l.pauta)?.label||l.pauta;
const descripcion=l=>[l.farmaco,l.dosis,l.via,opcion(l),l.induccion&&'Inducción '+l.induccion].filter(Boolean).join(' · ');
const periodo=l=>[l.efectiva&&'Efecto '+formato(l.efectiva),l.unidad==='INDETERMINADA'?'Duración indeterminada':
    l.cantidad&&l.cantidad+(l.unidad==='DIAS'?' días':' meses'),l.fin&&'Hasta '+formato(l.fin)].filter(Boolean).join(' · ');
function historico(estado,box){
    h.medicacionVigente.pintarResumen(box,{
        items:[...estado.vigentes,...estado.programados].map(l=>h.medicacionVigente.vistaLinea(l)),
        mensaje:'Sin tratamientos vigentes ni programados en esta fecha.'
    });
}
let ultima=null,editor,estado,notas,restaurando=false,anteriorFecha='',anteriorHoja='';
function origen(f){
    ultima=f;
    return {estado:'vacio',lineas:[]};
}
function previos(){
    const antiguo=$('tratamientosPreviosPanel');
    if(!antiguo)return;
    antiguo.hidden=true;antiguo.style.display='none';
    let zona=$('r17Previos');
    if(!zona){
        zona=node('section','','t2med');zona.id='r17Previos';
        antiguo.after(zona);
        for(const ev of ['input','change'])zona.addEventListener(ev,notificar);
    }
    zona.replaceChildren();
    return zona;
}
function notificar(){
    if(restaurando)return;
    $('reuMedicacion').dispatchEvent(new Event('change',{bubbles:true}));
    requestAnimationFrame(()=>h.form.refreshOpenCollapsibles?.());
}
function obtener(){
    if(!ultima)return {vigentes:[],programados:[]};
    if(String(ultima.pathology||ultima.Diagnostico_Primario).toUpperCase()!==hoja())
        throw Error('La patología de la visita no coincide con la historia seleccionada.');
    if(fecha()&&fecha()<h.reumaProfile.lab.fecha(ultima.Fecha_Visita))
        throw Error('La nueva visita no puede preceder al acto de referencia.');
    return R17Historia.resolver(ultima,fecha());
}
function montarEditor(borrador=[],obs=''){
    const panel=$('reuMedicacion'),pre=primera()?previos():null;
    const resumen=$('reuPrescripciones');
    if(resumen)resumen.previousElementSibling.textContent='Medicación en la fecha de la visita';
    panel.replaceChildren();
    editor=null;restaurando=true;
    anteriorFecha=fecha();anteriorHoja=hoja();
    delete panel.dataset.errorLectura;
    try {
        estado=obtener();
        if(resumen)historico(estado,resumen);
        const area=node('div');
        panel.append(area);
        editor=R17Tarjetas.montar(area,{...estado,hoja:hoja(),primera:primera(),fecha,destinoPrevios:pre,borrador});
        const lbl=node('label','Observaciones de medicación','nx-campo');
        notas=node('input','','nx-campo__control');notas.type='text';notas.value=obs;lbl.append(notas);panel.append(lbl);
    }catch(e){
        panel.dataset.errorLectura=e.message;
        panel.textContent=e.message;
        if(resumen)resumen.textContent=e.message;
    }finally{restaurando=false;}
    requestAnimationFrame(()=>h.form.refreshOpenCollapsibles?.());
}
function remonta(){
    if(restaurando||!activo()||anteriorFecha===fecha()&&anteriorHoja===hoja())return;
    if (ultima && (hoja()!==String(ultima.pathology||ultima.Diagnostico_Primario).toUpperCase() ||
        !fecha() || fecha()<h.reumaProfile.lab.fecha(ultima.Fecha_Visita))) {
        $('fechaVisita').value=anteriorFecha;$('diagnosticoPrimario').value=anteriorHoja.toLowerCase();
        h.form.adaptarFormulario($('diagnosticoPrimario').value);
        h.utils.mostrarNotificacion('Conserva la patología del acto de referencia y elige una fecha igual o posterior.','warning');
        return;
    }
    const guardado=editor?.borrador()||[];
    const cambioDx=anteriorHoja!==hoja();
    const afectados=guardado.filter(b=>cambioDx?b.rx?.familia==='LocalesSjogren'||b.rx?.finalidad||b.ajuste?.finalidad:['vigente','pendiente'].includes(b.tipo));
    if(afectados.length&&!confirm('El cambio requiere volver a revisar las decisiones de medicación afectadas. ¿Descartarlas y continuar?')){
        $('fechaVisita').value=anteriorFecha;$('diagnosticoPrimario').value=anteriorHoja.toLowerCase();
        h.form.adaptarFormulario($('diagnosticoPrimario').value);
        return;
    }
    montarEditor(guardado.filter(b=>!afectados.includes(b)),notas?.value||'');
}
function montar(...args){
    if(!activo())return base.montar(...args);
    // Solo los perfiles anteriores admiten una fecha única de tratamiento.
    $('fechaInicioTratamiento')?.closest('.nx-campo')?.remove();
    base.mostrarHistorico();
    montarEditor();
    $('reuMedicacion').addEventListener('r17edicion',notificar);
    $('diagnosticoPrimario').addEventListener('change',remonta);
    $('fechaVisita').addEventListener('change',remonta);
}
function adaptar(lineas,referencias){
    const referenciasPorId=new Map([...referencias,...lineas.filter(l=>l.decision==='Entrada')].map(l=>[l.episodioId,l]));
    return lineas.map(l=>({...l,anterior:l.decision==='Prescribir'||l.decision==='Entrada'?null:referenciasPorId.get(l.episodioId)||null,
        actual:['CancelarInicio','Discontinuar'].includes(l.decision)?null:l}));
}
function recoger(){
    const panel=$('reuMedicacion');
    if(panel.dataset.errorLectura||!editor)throw Error(panel.dataset.errorLectura||'No se pudo cargar el editor de tratamientos.');
    if (ultima && ($('idPaciente').value.trim()!==ultima.ID_Paciente ||
        hoja()!==String(ultima.pathology||ultima.Diagnostico_Primario).toUpperCase()))
        throw Error('La historia seleccionada no corresponde al paciente o a la patología de la visita.');
    const r17={...editor.leer(),anteriorId:ultima?.Acto_ID||''};
    const observaciones=notas.value.trim();
    if(fecha()&&hoja()&&$('idPaciente').value.trim()){
        const lista=ultima?R17Historia.actos(ultima):[];
        const nueva={...r17,observaciones,fecha:fecha(),hoja:hoja(),id:'T3-VALIDAR',cip:$('idPaciente').value.trim()};
        R17Adaptador.aFila(nueva);
        R17Motor.resolver([...lista,nueva],nueva.fecha);
    }
    return {r17,observaciones,lineas:adaptar(r17.lineas,[...estado.programados,...estado.vigentes])};
}
function leer(){
    if(!activo())return base.leer();
    const borrador={tarjetas:editor?.borrador()||[],fecha:fecha(),anteriorId:ultima?.Acto_ID||''};
    try{return {...recoger(),borrador}}
    catch(e){return {lineas:[],observaciones:notas?.value||'',error:e.message,borrador}}
}
// Solo lectura: vigentes del acto actual sin decisión expresa, por episodio. null si no se puede leer.
function vigentesSinDecision(){
    if(!activo())return null;
    try{
        const decididos=new Set(recoger().lineas.filter(l=>['Mantener','Ajustar','Discontinuar'].includes(l.decision)).map(l=>l.episodioId));
        return estado.vigentes.filter(v=>!decididos.has(v.episodioId)).length;
    }catch(e){return null}
}
function error(){
    if(!activo())return base.error();
    try{recoger();return ''}catch(e){return e.message}
}
function restaurar(datos){
    if(!activo())return base.restaurar(datos);
    if(!datos.borrador||datos.borrador.anteriorId!==(ultima?.Acto_ID||'')){
        $('reuMedicacion').dataset.errorLectura='Revisa el origen del borrador de medicación antes de continuar.';
        $('reuMedicacion').prepend(node('p',$('reuMedicacion').dataset.errorLectura));
        return;
    }
    if(datos.borrador.fecha)$('fechaVisita').value=datos.borrador.fecha;
    montarEditor(datos.borrador.tarjetas,datos.observaciones);
}
function nota(med){
    const lineas=med.r17.previos.map(l=>'Tratamiento previo: '+[descripcion(l),l.motivo].filter(Boolean).join(' · '));
    for(const l of med.lineas){
        const decision=({Entrada:'Tratamiento de entrada',Prescribir:'Prescripción',CancelarInicio:'Cancelar inicio'})[l.decision]||l.decision;
        const rx=l.anterior&&l.decision==='Ajustar'?descripcion(l.anterior)+' → '+descripcion(l):descripcion(l);
        lineas.push([decision,rx,periodo(l),l.motivo,l.adherencia&&'Adherencia: '+l.adherencia,
            l.efectos&&'Efectos adversos: '+l.efectos,l.detalle,l.finalidad,l.fh&&'Solicitud FH: '+l.fh].filter(Boolean).join(' · '));
    }
    if(med.observaciones)lineas.push('Observaciones: '+med.observaciones);
    return lineas;
}
function consultar(f){
    $('fechaInicioTratamiento')?.closest('.nx-campo')?.remove();
    const lista=R17Historia.actos(f),a=lista.at(-1),panel=$('reuMedicacion'),zona=primera()?previos():null;
    const situacion=R17Historia.resolver(f);
    const antes=R17Motor.resolver(lista.slice(0,-1),a.fecha);
    base.mostrarHistorico(f);
    if(zona){
        zona.append(node('strong','Tratamientos previos'));
        for(const l of a.previos)zona.append(node('p',[descripcion(l),l.motivo].filter(Boolean).join(' · ')));
        if(!a.previos.length)zona.append(node('p','Sin registro'));
    }
    panel.replaceChildren(node('strong','Decisiones de esta visita'));
    const decisiones=nota({r17:{previos:[]},lineas:adaptar(a.lineas,[...antes.programados,...antes.vigentes]),observaciones:a.observaciones});
    for(const texto of decisiones)panel.append(node('div',texto,'t2card'));
    if(!decisiones.length)panel.append(node('p','Sin decisiones registradas.'));
    const listado=node('ul','','nx-acciones');historico(situacion,listado);
    panel.append(node('strong','Medicación en la fecha del acto'),listado);
}
h.medicacionUI=Object.freeze({...base,periodo,montar,leer,error,restaurar,origen,nota,consultar,vigentesSinDecision});
})(globalThis);
