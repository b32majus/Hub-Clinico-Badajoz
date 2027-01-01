// Adaptación aislada de modules/r17/tarjetas2b.js (7911b1dd).
import {abrirCima} from './derma_cima.js';
import {datosFH} from './review.js';
// Adaptación del editor de reumaMedicacionUI para el transporte plano R17.
(function(root) {
'use strict';
const familias={Sistemicos:['Sistémicos convencionales','sistemico'],Biologicos:['Biológicos','biologico'],Topicos:['Tópicos','topico'],Fototerapia:['Fototerapia','foto'],Antibioticos:['Antibióticos','antibiotico'],Otros:['Otros','otro']};
const fechaVisible=d=>d.split('-').reverse().join('/');
const campos = ['farmaco','dosis','via','pauta','pautaOtro','induccion','registro','principio'];
const receta = d => Object.fromEntries(campos.map(k=>[k,String(d?.[k]??'').trim()]));
function nodo(tag, clase, ...hijos) {
    const el=document.createElement(tag); el.className=clase;el.append(...hijos);return el;
}
function entrada(valor='',tipo='text') {
    const el=nodo('input','');el.type=tipo;el.value=valor;return el;
}
function opciones(items,valor='',vacio='—') {
    const el=nodo('select','');el.dataset.noCustomSelect='true';
    if(vacio) el.add(new Option(vacio,''));
    for(const opt of items) el.add(Array.isArray(opt)?new Option(opt[1],opt[0]):new Option(opt,opt));
    if(valor&&![...el.options].some(o=>o.value===valor))el.add(new Option(valor,valor));
    el.value=valor;return el;
}
function campo(nombre,el,clase='') {
    if(!el.hasAttribute('aria-label'))el.setAttribute('aria-label',nombre);
    return nodo('label','t2campo '+clase,nodo('span','',nombre),el);
}
function boton(titulo,accion,clase='') {
    const b=nodo('button','t2btn '+clase,titulo);b.type='button';b.onclick=accion;return b;
}
const fallo=msg=>{throw Error(msg)};
function montar(el,{vigentes=[],programados=[],primera=false,hoja,fecha,previos=[],destinoPrevios,borrador=[]}) {
    const hub=root.HubTools, sj=String(hoja).toUpperCase()==='SJOGREN';
    const avisar=()=>el.dispatchEvent(new CustomEvent('r17edicion',{bubbles:true}));
    const wrap=nodo('section','t2med');el.replaceChildren(wrap);
    wrap.addEventListener('input',avisar);wrap.addEventListener('change',avisar);
    const tarjetas=nodo('div','t2lista'),anteriores=nodo('div','t2lista');
    const slots=()=>[...tarjetas.children].reduce((n,c)=>n+(c.cost?.()||0),0);
    function duracion(box,original={},ajuste=false) {
        const cantidad=entrada('','number');cantidad.min='1';cantidad.step='1';cantidad.placeholder='N.º';
        const unidad=opciones([['DIAS','Días'],['MESES','Meses'],['INDETERMINADA','∞ Indeterminada']],'',ajuste?'Conservar':'Sin indicar');
        const efectiva=entrada('','date'), fin=nodo('small','t2fin');
        const referencia=()=>typeof fecha==='function'?fecha():fecha;
        const inicio=()=>efectiva.value||(original.estado==='Inicio programado'&&original.efectiva)||referencia();
        function pintar(){
            cantidad.disabled=unidad.value==='INDETERMINADA';
            if(cantidad.disabled)cantidad.value='';
            fin.textContent='';
            if(cantidad.value && unidad.value) {
                try {fin.textContent='Hasta '+fechaVisible(root.R17Motor.fin(inicio(),cantidad.value,unidad.value))}catch{}
            }else if(ajuste&&!unidad.value&&!cantidad.value&&original.fin)fin.textContent='Hasta '+fechaVisible(original.fin);
        }
        cantidad.addEventListener('input',pintar);unidad.onchange=pintar;efectiva.onchange=pintar;
        box.append(nodo('div','t2campo t2dur',nodo('span','','Duración'),nodo('div','t2par',cantidad,unidad),fin),campo('Fecha efectiva · opcional',efectiva));
        cantidad.setAttribute('aria-label','Duración');unidad.setAttribute('aria-label','Unidad de duración');
        pintar();
        return ()=>{
            if((cantidad.value&&!unidad.value)||(['DIAS','MESES'].includes(unidad.value)&&(!cantidad.value||!cantidad.checkValidity())))fallo('Completa la duración con un número entero positivo y su unidad.');
            if(efectiva.validity.badInput)fallo('Revisa la fecha efectiva.');
            return {cantidad:cantidad.value,unidad:unidad.value,efectiva:efectiva.value,fin:cantidad.value?root.R17Motor.fin(inicio(),cantidad.value,unidad.value):''};
        };
    }
    // El selector de presentaciones y los controles de pauta se comparten con el formulario clínico.
    function editor(box,datos={},modo){
        const previo=modo==='previo', ajuste=modo==='Ajustar', entradaInicial=modo==='Entrada';
        const fam=opciones(Object.keys(familias).filter(f=>f!=='LocalesSjogren'||sj&&!previo).map(f=>[f,familias[f][0]]),datos.familia||'Sistemicos',null);
        fam.disabled=ajuste;
        const grid=nodo('div','t2grid');box.append(grid);
        let leer, datosRx;
        function crear(d){
            const familia=fam.value, rx=receta(d),local=familia==='LocalesSjogren';
            grid.replaceChildren(campo('Familia',fam));
            let select,buscar;
            const camposUI={}; datosRx=()=>({familia,...rx});
            if(local){
                select=opciones(hub.medicacionDatos.productosLocales,rx.farmaco);
                grid.append(campo('Producto local',select,'t2wide'));
                camposUI.dosis=entrada(rx.dosis);
                grid.append(campo('Dosis o frecuencia',camposUI.dosis));
            } else {
                select=nodo('select','treatment-select');select.add(new Option('','No'));
                buscar=entrada(rx.farmaco);buscar.placeholder='Presentación o principio activo';buscar.setAttribute('aria-label','Buscar medicamento CIMA');
                const alerta=nodo('small','t2fin');alerta.setAttribute('role','status');
                function registrar(item){
                    if(!select.__reuAcepta(item)){buscar.value=rx.farmaco;return}
                    buscar.value=item.name;select.replaceChildren(new Option(item.name,item.name||'No'));select.__picked=item;
                    select.dispatchEvent(new Event('change'));
                }
                buscar.onchange=()=>{if(buscar.value.trim()!==rx.farmaco)registrar({name:buscar.value.trim()})};
                const cima=boton('Buscar en CIMA',()=>abrirCima({origen:cima,vigente:()=>cima.isConnected,aplicar:v=>registrar({name:[v.nombre,v.presentacion,v.cn?'CN '+v.cn:''].filter(Boolean).join(' · '),principio_activo:v.principio,nregistro:v.registro})}));
                grid.append(nodo('div','t2campo t2wide',nodo('span','','Medicamento · CIMA'),nodo('div','t2busca',buscar,cima),alerta));
                select.__reuAcepta=drug=>{
                    alerta.textContent='';
                    if(!ajuste)return !rx.farmaco||rx.farmaco===drug?.name||confirm('¿Cambiar de presentación y limpiar los datos de esta receta?');
                    if(rx.farmaco===drug?.name||drug?.principio_activo&&rx.principio&&rx.principio.toUpperCase()===drug.principio_activo.trim().toUpperCase())return true;
                    alerta.textContent='Para otro principio activo, crea una prescripción.';return false;
                };
                const op=root.FarmaciaPautasCatalog.getPautaOptions().map(p=>[p.value,p.label]);
                for(const [k,titulo,items] of [['dosis','Dosis'],['via','Vía',['SC','IV','Oral','IM','Otra','No informado']],['pauta','Pauta',op],['pautaOtro','Otra pauta'],['induccion','Inducción',['Sí','No']]]){
                    const c=items?opciones(items,rx[k]):entrada(rx[k]);
                    if(k==='pauta')c.classList.add('treatment-pauta-select');
                    camposUI[k]=c;grid.append(campo(titulo,c));
                }
            }
            const motivo=previo?entrada(d.motivo):null;
            if(motivo)grid.append(campo('Motivo de retirada',motivo,'t2wide'));
            const plazo=previo||entradaInicial?null:duracion(grid,d,ajuste);
            const finalidad=sj&&!previo?opciones(hub.medicacionDatos.finalidades,d.finalidad):null;
            if(finalidad)grid.append(campo('Finalidad',finalidad));
            const fh=!previo&&!local&&!entradaInicial&&familia!=='Fototerapia'?opciones(['Inicio','Switch']):null;
            if(fh)grid.append(campo('Solicitud a FH',fh));
            const extra=fh?datosFH(grid,fh,camposUI.via,datos.dx||hoja):null;
            function sincronizar(){
                for(const c of Object.values(camposUI))c.disabled=!rx.farmaco;
                if(camposUI.pautaOtro){
                    const otro=camposUI.pauta.value==='OTRO';
                    camposUI.pautaOtro.hidden=camposUI.pautaOtro.parentElement.hidden=!otro;
                    camposUI.pautaOtro.disabled=!otro||!rx.farmaco;
                    if(!otro)camposUI.pautaOtro.value='';
                }
            }
            select.addEventListener('change',()=>{
                if(!ajuste&&rx.farmaco&&rx.farmaco!==select.value){
                    for(const c of Object.values(camposUI))c.value='';
                    if(finalidad)finalidad.value='';
                    if(fh){fh.value='';extra.reset()}
                    for(const c of grid.querySelectorAll('.t2par input,.t2par select,input[type=date]')){c.value='';c.disabled=false;}
                    for(const c of grid.querySelectorAll('.t2fin'))c.textContent='';
                }
                rx.farmaco=select.value==='No'?'':select.value;
                rx.principio=select.__picked?.principio_activo||'';
                rx.registro=String(select.__picked?.nregistro||'');
                sincronizar();avisar();
            });
            camposUI.pauta?.addEventListener('change',sincronizar);sincronizar();
            leer=()=>{
                if(!rx.farmaco||buscar&&buscar.value.trim()!==rx.farmaco.trim())fallo('Selecciona el medicamento en la lista o quita la tarjeta vacía.');
                for(const [k,c] of Object.entries(camposUI))rx[k]=c.value.trim();
                if(rx.pauta==='OTRO'&&!rx.pautaOtro)fallo('Escribe la otra pauta.');
                if(previo)return {familia,farmaco:rx.farmaco,principio:rx.principio,dosis:rx.dosis,via:rx.via,pauta:rx.pauta,pautaOtro:rx.pautaOtro,motivo:motivo.value.trim()};
                const fechaDatos=plazo?plazo():{};
                if(ajuste&&!campos.some(k=>rx[k]!==String(d[k]??''))&&!fechaDatos.unidad&&!fechaDatos.efectiva&&(!finalidad||finalidad.value===(d.finalidad||'')))fallo('Modifica la receta, la duración o la fecha para ajustar.');
                return {familia,...rx,...fechaDatos,finalidad:finalidad?.value||'',fh:fh?.value||'',solicitud:extra?.leer()};
            };
        }
        let anterior=fam.value;
        fam.onchange=()=>{
            if(grid.querySelector('.t2busca input,select[aria-label="Producto local"]')?.value&&!confirm('¿Cambiar de familia y vaciar esta tarjeta?')){fam.value=anterior;return}
            anterior=fam.value;crear({});avisar();
        };
        crear(datos);const get=()=>leer(); get.datos=()=>datosRx();return get;
    }
    // Recuperar borradores con la misma identidad, incluso si una tarjeta todavía está a medias.
    const controles=z=>[...z.querySelectorAll('input,select')].filter(c=>!c.classList.contains('treatment-select'));
    const valores=z=>controles(z).map(c=>c.type==='checkbox'?c.checked:c.value);
    function recuperar(z,lista){
        controles(z).forEach((c,i)=>{
            if(lista?.[i]===undefined)return;
            if(c.type==='checkbox')c.checked=lista[i]===true;else c.value=lista[i];
            if(c.dataset.d19sync||c.classList.contains('treatment-pauta-select')||c.getAttribute('aria-label')==='Unidad de duración'||c.type==='date')
                c.dispatchEvent(new Event('change'));
        });
    }
    function agregar(tipo,d={},mem){
        const previo=tipo==='previo', inicial=tipo==='Entrada', nueva=tipo==='Prescribir', pendiente=tipo==='pendiente';
        if(previo?anteriores.childElementCount>=9:!d.episodioId&&slots()>=18){alert('Se ha alcanzado la capacidad de este bloque.');return}
        const tarjeta=nodo('article','t2card'),acciones=nodo('div','t2acciones'),titulo=nodo('strong','',previo?'Tratamiento previo':inicial?'Tratamiento de entrada':nueva?'Nueva prescripción':d.farmaco);
        const zona=nodo('div','t2zona'),cambio=nodo('div','t2zona');
        tarjeta.append(nodo('div','t2head',titulo,acciones),zona,cambio);
        const id=d.episodioId||('E-'+Array.from(crypto.getRandomValues(new Uint32Array(3)),n=>n.toString(36)).join('-'));
        const libre=previo||nueva||inicial;
        const original=libre?editor(zona,d,tipo):()=>({familia:d.familia,...receta(d),finalidad:d.finalidad||''});
        if(!libre)zona.append(nodo('div','t2resumen',[familias[d.familia]?.[0],d.dosis,d.via,d.pautaOtro||root.FarmaciaPautasCatalog.getPautaOptions().find(o=>o.value===d.pauta)?.label||d.pauta,d.unidad==='INDETERMINADA'?'∞ Indeterminada':d.fin?'Hasta '+fechaVisible(d.fin):'',pendiente?'Inicio programado '+fechaVisible(d.efectiva):''].filter(Boolean).join(' · ')));
        let decision='',leerCambio=()=>({}),datosCambio;
        function elegir(opcion){
            const siguiente=decision===opcion?'':opcion;
            if(!decision&&siguiente&&slots()>=18)return alert('No quedan posiciones disponibles para este cambio.');
            let base;
            if(siguiente)try{base=original()}catch(e){alert(e.message);return}
            if(decision&&!confirm('¿Descartar los cambios de esta decisión?'))return;
            decision=siguiente;cambio.replaceChildren();datosCambio=null;
            if(inicial)zona.inert=!!decision;
            for(const b of acciones.querySelectorAll('[data-accion]'))b.setAttribute('aria-pressed',String(b.dataset.accion===decision));
            avisar();if(!decision)return;
            if(decision==='Mantener'){
                const adh=opciones(['Buena','Regular','Mala','No evaluada']);
                cambio.append(campo('Adherencia',adh));leerCambio=()=>({adherencia:adh.value});return;
            }
            const ajustar=decision==='Ajustar', baja=decision==='Discontinuar';
            const editar=ajustar?editor(cambio,{...d,...base,...mem?.ajuste},'Ajustar'):()=>({});
            datosCambio=editar.datos; const grupo=nodo('div','t2grid');cambio.append(grupo);
            const motivo=opciones(ajustar?['Respuesta insuficiente','Tolerabilidad','Efectos adversos','Optimización','Cambio de presentación','Otro']:['Falta de eficacia','Pérdida de eficacia','Efectos adversos','Remisión','Decisión del paciente','Otro']);
            const efectos=opciones(['Sí','No','No consta']),detalle=entrada(),fechaE=entrada('','date'),fh=opciones(['Discontinuación']);
            if(baja)grupo.append(campo('Fecha efectiva · opcional',fechaE));
            grupo.append(campo('Motivo',motivo,'t2wide'));
            if(baja||ajustar)grupo.append(campo('Efectos adversos',efectos),campo('Detalle',detalle,'t2wide'));
            if(baja&&base.familia!=='LocalesSjogren')grupo.append(campo('Notificar a FH',fh));
            leerCambio=()=>{
                if(motivo.value==='Efectos adversos'&&efectos.value==='No')fallo('Revisa la contradicción entre el motivo y los efectos adversos.');
                return {...editar(),motivo:motivo.value,efectos:efectos.value,detalle:detalle.value.trim(),...(baja?{efectiva:fechaE.value,fh:fh.value}:{})};
            };
        }
        if(!previo&&!nueva)for(const accion of pendiente?['Ajustar','CancelarInicio']:inicial?['Ajustar','Discontinuar']:['Mantener','Ajustar','Discontinuar']){
            const b=boton(accion==='CancelarInicio'?'Cancelar inicio':accion,()=>elegir(accion));
            b.dataset.accion=accion;b.setAttribute('aria-pressed','false');acciones.append(b);
        }
        if(libre){
            const quitar=boton('Quitar',()=>{tarjeta.remove();avisar()},'t2quitar');
            const icono=nodo('i','fas fa-trash-alt');icono.setAttribute('aria-hidden','true');
            quitar.prepend(icono);quitar.setAttribute('aria-label','Quitar '+titulo.textContent.toLowerCase());
            acciones.append(quitar);
        } else {
            const marca=nodo('span','nx-etiqueta '+(pendiente?'nx-etiqueta--aviso':'nx-etiqueta--ok'),pendiente?'Inicio programado':'Vigente');
            acciones.prepend(marca);
        }
        tarjeta.cost=()=>inicial&&decision?2:libre||decision?1:0;
        tarjeta.leer=()=>{
            if(previo)return original();
            if(!libre&&!decision)return [];
            const base={...original(),episodioId:id};
            const lista=libre?[{...base,decision:tipo}]:[];
            if(decision)lista.push({...base,decision,...leerCambio()});
            return lista;
        };
        tarjeta.borrador=()=>({tipo,id,decision,rx:original.datos?.(),ajuste:datosCambio?.(),valores:valores(zona),cambios:valores(cambio)});
        (previo?anteriores:tarjetas).append(tarjeta);
        if(mem){
            recuperar(zona,mem.valores);
            if(mem.decision){elegir(mem.decision);recuperar(cambio,mem.cambios)}
            mem=null;
        }
    }
    const crear=(titulo,tipo)=>boton(titulo,()=>{agregar(tipo);avisar()});
    const barra=nodo('div','t2acciones');
    if(primera)barra.append(crear('Añadir tratamiento de entrada','Entrada'));
    const alta=crear('Prescribir','Prescribir');alta.classList.add('t2primario');barra.append(alta);
    wrap.append(nodo('div','t2head',nodo('strong','','Prescripción'),barra),tarjetas);
    for(const d of vigentes)agregar('vigente',d,borrador.find(m=>m.tipo==='vigente'&&m.id===d.episodioId));
    for(const p of programados){
        if(!vigentes.some(v=>v.episodioId===p.episodioId)&&p.estado==='Inicio programado')agregar('pendiente',p,borrador.find(m=>m.tipo==='pendiente'&&m.id===p.episodioId));
        else tarjetas.append(nodo('div','t2resumen',[p.farmaco,p.estado,p.efectiva&&fechaVisible(p.efectiva)].filter(Boolean).join(' · ')));
    }
    for(const m of borrador.filter(m=>m.tipo==='Entrada'||m.tipo==='Prescribir'))agregar(m.tipo,{...m.rx,episodioId:m.id},m);
    return {borrador:()=>[...anteriores.children,...tarjetas.children].filter(c=>c.borrador && c.cost()).map(c=>c.borrador()),leer:()=>({lineas:[...tarjetas.children].flatMap(c=>c.leer?.()||[]),previos:[...anteriores.children].map(c=>c.leer())})};
}
root.DermaTarjetas={montar};
})(globalThis);
