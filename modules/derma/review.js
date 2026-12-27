// D19 is a field checklist, never an order transport or a source of treatment.
export function installReview({current,valueFor}){
  const dialog=document.getElementById('fhReview');
  const list=document.getElementById('fhRows');
  const context=document.getElementById('fhPatient');
  function addSection(title,items){
    const section=document.createElement('section');
    const heading=document.createElement('h3');
    heading.textContent=title;
    section.append(heading);
    const dl=document.createElement('dl');
    for(const [name,value] of items){
      const dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=name;dd.textContent=value||'Sin consignar';
      dl.append(dt,dd);
    }
    section.append(dl);list.append(section);
  }
  function show(){
    if(!current.activeVisitId||current.pathology!=='pso'||current.view!=='visit'||
       document.getElementById('patientCip').value.trim().toUpperCase()!==current.patient||
       document.getElementById('visitForm').inert)return;
    const follow=current.visit==='seguimiento';
    const pasi=follow?document.getElementById('pasiStatus'):null;
    context.textContent=[current.patient,follow?'Seguimiento':'Primera visita','Psoriasis · SES_PSOR',valueFor('fecha_visita')||'Fecha pendiente'].join(' · ');
    list.replaceChildren();
    addSection('Datos de la visita',[
      ['BSA',valueFor('bsa')],['PGA',valueFor('pga')],
      ['PASI',pasi?.dataset.state==='complete'?pasi.textContent:'Sin total disponible'],
      ['DLQI','Sin puntuación validada'],
      ['Tratamiento sistémico previo','Confirmar expresamente, con detalle o motivo si procede.']
    ]);
    addSection('Revisión previa al inicio',[
      ['Analítica completa en los últimos 3 meses','Por verificar'],
      ['Vacunación y decisión de inicio','Se documentan por separado.'],
      ['IMC, tabaco y condicionantes','Requieren revisión específica.']
    ]);
    addSection('Solicitud pendiente de definir',[
      ['Fármaco solicitado','Por indicar. Los antecedentes no son una solicitud.'],
      ['Dosis, vía y pauta','Por indicar en la solicitud'],
      ['Inducción y justificación','Por indicar en la solicitud']
    ]);
    dialog.showModal();dialog.scrollTop=0;
  }
  for(const id of ['reviewFH','bottomFH'])document.getElementById(id).addEventListener('click',show);
  for(const id of ['fhClose','fhDone'])document.getElementById(id).addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{list.replaceChildren();context.textContent='';});
}
