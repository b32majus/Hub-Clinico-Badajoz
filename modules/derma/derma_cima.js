// Consulta explícita y aislada del formulario. No se transmite el texto de la tarjeta.
let activa;
function crear(tipo, texto, clase) {
  const nodo=document.createElement(tipo);
  if(texto) nodo.textContent=texto;
  if(clase) nodo.className=clase;
  return nodo;
}
function boton(texto, accion, principal=false) {
  const b=crear('button',texto,'nx-boton nx-boton--'+(principal?'principal':'secundario'));
  b.type='button';
  b.addEventListener('click',accion);
  return b;
}
export function abrirCima({origen,vigente,aplicar}) {
  if(activa?.open || !vigente()) return;
  const api=window.HubTools?.cimaSearch;
  const d=crear('dialog');
  activa=d;
  d.id='dermaCima';
  d.setAttribute('aria-labelledby','dermaCimaTitulo');
  const titulo=crear('h2','Buscar en CIMA');
  titulo.id='dermaCimaTitulo';
  const cab=crear('header');
  cab.append(titulo,boton('Volver a la visita',()=>d.close()));
  const aviso=crear('p','Escribe solo un medicamento o principio activo. La consulta se envía a la AEMPS. No introduzcas datos personales.','dc-aviso');
  const form=crear('form');
  const label=crear('label','Medicamento o principio activo','nx-campo__etiqueta');
  const q=crear('input',null,'nx-campo__control');
  q.type='search'; q.id='dermaCimaTexto'; q.autocomplete='off'; q.spellcheck=false; q.maxLength=80;
  label.htmlFor=q.id;
  const buscar=crear('button','Buscar','nx-boton nx-boton--principal');
  buscar.type='submit';
  form.append(q,buscar);
  const estado=crear('p',null,'dc-estado');
  estado.setAttribute('role','status');
  const lista=crear('div',null,'dc-lista');
  const ayuda=crear('p','La selección identifica el producto. La dosis, la vía y la pauta se registran por separado.','dc-ayuda');
  d.append(cab,aviso,label,form,estado,lista,ayuda);
  let turno=0;
  const valido=n=>d.open && n===turno && origen.isConnected && vigente();
  function limpiar() {turno++; lista.replaceChildren(); estado.textContent='';buscar.disabled=false;}
  function usar(item,envase,n) {
    if(!valido(n))return;
    d.close();
    aplicar({nombre:item.name,registro:item.nregistro,principio:item.principio_activo||'',
      cn:envase?.cn||'',presentacion:envase?.nombre||''});
  }
  function resultados(items) {
    limpiar();
    const id=turno;
    estado.textContent=items.length?'Selecciona un medicamento para consultar sus presentaciones.':'Sin coincidencias. Prueba con otro término o usa la entrada manual.';
    for(const item of items) {
      const b=boton(item.name,()=>envases(item,items,id));
      b.classList.add('dc-producto');
      b.append(crear('small',[item.principio_activo,'Registro '+item.nregistro].filter(Boolean).join(' · ')));
      lista.append(b);
    }
    lista.scrollTop=0;
  }
  async function envases(item,items,n) {
    if(!valido(n))return;
    limpiar();
    const id=turno;
    estado.textContent='Consultando presentaciones…';
    const atras=boton('Volver a resultados',()=>resultados(items));
    const solo=boton('Usar solo el nombre',()=>usar(item,null,id));
    solo.classList.add('dc-nombre');
    lista.append(crear('strong',item.name),atras,solo);
    lista.scrollTop=0;
    atras.focus({preventScroll:true});
    const datos=await api.presentations(item.nregistro).catch(()=>null);
    if(!valido(id))return;
    if(!datos?.results.length) {
      estado.textContent=datos?.source==='aemps'?'Sin presentaciones para este registro.':'No se han podido consultar las presentaciones. Puedes usar solo el nombre.';
      return;
    }
    estado.textContent='Elige una presentación o utiliza solo el nombre.';
    for(const envase of datos.results) {
      const b=boton(envase.nombre,()=>usar(item,envase,id));
      b.classList.add('dc-envase');
      b.append(crear('small','CN '+envase.cn+(envase.comercializado?'':' · Comercialización sin confirmar')+
        (envase.problemaSuministro?' · Problema de suministro comunicado':'')));
      lista.append(b);
    }
  }
  q.addEventListener('input',limpiar);
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    limpiar();
    const texto=q.value.trim();
    const id=turno;
    if(!valido(id))return;
    if(texto.length<2 || !/^\p{L}[\p{L}\p{M}\d .,+()/%-]*$/u.test(texto) ||
       /(?:DEMO-|\bCIP\b|\d{6,})/i.test(texto)){
      estado.textContent='Usa un nombre de medicamento de al menos dos letras, sin identificadores.';
      q.focus();return;
    }
    buscar.disabled=true;
    estado.textContent='Consultando CIMA…';
    const datos=api ? await api.searchPresentations(texto,{incluirPrincipio:true}).catch(()=>null) : null;
    if(!valido(id))return;
    buscar.disabled=false;
    if(datos?.source!=='aemps') {
      estado.textContent='CIMA no está disponible. Vuelve a la visita para usar el catálogo local o escribir el medicamento.';
      return;
    }
    resultados(datos.results);
  });
  d.addEventListener('close',()=>{turno++;d.remove();if(activa===d)activa=null;},{once:true});
  document.body.append(d);
  d.showModal();q.focus();
}
