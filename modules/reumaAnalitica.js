// REU-08. La captura y el panel consumen el mismo diccionario que el adaptador de libro.
(function (root) {
    'use strict';
    const perfil = root.HubTools?.reumaProfile;
    if (!perfil) return;
    const lab = perfil.lab;
    const porId = id => document.getElementById(id);
    const valor = id => porId(id)?.value?.trim() || '';
    const texto = v => String(v ?? '').trim();
    const grupos = ['Sangre','Orina'];
    const distinto = k => /Sin_hallazgos|No_realizado/.test(k);
    const etiqueta = k => k.split('_').slice(1).join(' ').toLowerCase();
    const esLimite = e => lab.cotas.includes(e);
    const fechaVisible = f => f ? f.split('-').reverse().join('/') : 'sin fecha de muestra';
    const formato = v => String(v).replace('.',',');
    const exacto = (r,m) => r[m.clave] ?? r[m.dato];
    function registro(d) {
        const a = d.analiticaManual || d;
        const r = { ...a, PCR_Unidad: d.pcrUnit ?? d.PCR_Unidad ?? d.pcrUnidad };
        for (const m of lab.medidas) if (m.id) r[m.clave] = exacto(d,m);
        return r;
    }
    function medicion(r,m) {
        const e = texto(r[m.estado]);
        const limite = esLimite(e);
        const v = texto(m.id && !limite ? exacto(r,m) : r[m.valor]);
        if (!e && /^(ND|NA|---|N\/A)$/i.test(v)) return null;
        if (!v && !e) return null;
        const unidad = m.unidad || texto(m.clave==='PCR' ? r.PCR_Unidad : r.Cociente_PC_Unidad);
        const metodo = m.clave==='Filtrado' ? texto(r.Filtrado_Metodo) : '';
        const estado = lab.estadosLab.includes(e);
        if (!v && estado) return { literal:e };
        const literal = (limite ? e+' ' : '') + (v ? formato(v)+' '+(unidad || '(unidad no consta)') : 'sin cifra') + (metodo ? ' · '+metodo : '');
        if ((e && e!=='Exacto' && !limite) || !lab.numero(v)) return {literal:literal+' · revisar'};
        if (limite || !unidad || (m.clave==='Cociente_PC' && !lab.unidadesCociente.includes(unidad))) return {literal};
        const n = m.clave==='PCR' ? root.HubTools.normalizer.pcrEnMgL({pcr:v,pcrUnit:unidad}) : Number(v.replace(',','.'));
        if (!Number.isFinite(n)) return {literal};
        return {literal,n,unidad:m.clave==='PCR'?'mg/L':unidad,metodo};
    }
    function resultados(r,grupo) {
        const items = [];
        for (const m of lab.medidas.filter(m=>m.grupo===grupo)) {
            const v = medicion(r,m);
            if (v) items.push({ ...v, clave:m.clave, nombre:m.nombre });
        }
        const sangre = grupo==='Sangre';
        const lista = (sangre ? lab.hem : lab.sed).filter(k=>r[k]==='SI');
        if (lista.length) items.push({ nombre:sangre?'Hemograma':'Sedimento', literal:lista.map(etiqueta).join(', ') });
        if (!sangre && ['Pendiente','No realizado'].includes(r.Proteinuria_Metodo))
            items.push({ nombre:'Proteinuria', literal:r.Proteinuria_Metodo });
        return items;
    }
    const cuando = (r,g) => [fechaVisible(lab.fecha(r[g+'_Fecha'])),lab.hora(r[g+'_Hora'])].filter(Boolean).join(' ');
    function resumen(datos) {
        if (!datos.analiticaManual && !datos.Acto_ID) return [];
        const r = registro(datos), partes = [];
        for (const g of grupos) {
            const items = resultados(r,g);
            if (items.length) partes.push(g+' ('+cuando(r,g)+') · '+items.map(x=>x.nombre+' '+x.literal).join(' · '));
            if (r[g+'_Revisada_ID']) partes.push(g+' · revisión de muestra anterior, sin nueva determinación');
        }
        return partes;
    }

    // Una referencia se conserva en su acto, sin generar otro resultado.
    // Una misma fecha no identifica una muestra. Tampoco resuelve un conflicto.
    function agrupar(filas,grupo) {
        const porMuestra = new Map(), referencias = [], historicos = [];
        for (const fila of filas || []) {
            const r = registro(fila);
            if (r[grupo+'_Revisada_ID']) referencias.push(r[grupo+'_Revisada_ID']);
            const id = texto(r[grupo+'_ID']);
            const fecha = lab.fecha(r[grupo+'_Fecha']), hora = lab.hora(r[grupo+'_Hora']);
            const items = resultados(r,grupo);
            if (!r.Acto_ID) {
                const antiguos = grupo==='Sangre'
                    ? [['PCR_LES','PCR LES','mg/L'],['PCR_Sjogren','PCR Sjögren','mg/L'],['VSG_LES','VSG LES','mm/h'],['VSG_Sjogren','VSG Sjögren','mm/h'],['Creatinina_LES','Creatinina LES','mg/dL'],['Hemograma_Alteraciones_LES','Hemograma LES','']]
                    : [['Proteinuria_LES','Proteinuria LES',''],['Sedimento_Urinario_LES','Sedimento LES','']];
                for(const [k,n,u] of antiguos) if(texto(r[k]) && !/^(?:ND|NA|---)$/.test(texto(r[k])))
                    items.push({ nombre:n,literal:(texto(r[k])+' '+u).trim() });
            }
            if (!items.length) continue;
            const muestra = { id, fecha, hora, items, visita:lab.fecha(r.Fecha_Visita ?? r.fechaVisita) };
            if (!lab.validoId(id)) { historicos.push(muestra); continue; }
            const lista = porMuestra.get(id) || [];
            if (!lista.some(p=>p.fecha===fecha && p.hora===hora && p.items.length===items.length &&
                p.items.every((v,i)=>v.nombre===items[i].nombre && v.literal===items[i].literal))) lista.push(muestra);
            porMuestra.set(id,lista);
        }
        const muestras = [...porMuestra.values()].flatMap(lista=>lista.map(p=>({...p,conflicto:lista.length>1})));
        const sinVinculo = referencias.filter(id=>!porMuestra.has(id)).length;
        muestras.sort((a,b)=>(b.fecha+b.hora).localeCompare(a.fecha+a.hora));
        return {muestras,historicos,sinVinculo};
    }
    function diferencias(muestras) {
        const cambios = [];
        for (const m of lab.medidas) {
            const puntos = muestras.filter(s=>s.fecha).map(s=>({s,v:s.items.find(i=>i.clave===m.clave)}));
            const usados = puntos.filter(p=>p.v);
            if (!usados.length) continue;
            const [a,b] = usados;
            const ambiguo = p=>puntos.some(q=>q!==p && q.s.fecha===p.s.fecha && (!p.s.hora || !q.s.hora || p.s.hora===q.s.hora));
            const compatible = p=>p && !p.s.conflicto && !ambiguo(p) && Number.isFinite(p.v.n);
            let linea = m.nombre+' · '+fechaVisible(a.s.fecha)+' · '+a.v.literal;
            if (compatible(a) && compatible(b) && a.v.unidad===b.v.unidad && a.v.metodo===b.v.metodo &&
                puntos.indexOf(b)===puntos.indexOf(a)+1) {
                const delta = Number((a.v.n-b.v.n).toPrecision(12));
                linea += ' · '+formato(b.v.n)+' → '+formato(a.v.n)+' '+a.v.unidad+' ('+(delta>0?'+':'')+formato(delta)+')';
            } else if (usados.length>1) linea += ' · sin comparación';
            linea += ' · '+usados.length+'/'+puntos.length+' muestras fechadas';
            cambios.push(linea);
        }
        return cambios;
    }

    function nodo(tag,clase,contenido) {
        const el=document.createElement(tag);
        if (clase) el.className=clase;
        if (contenido!=null) el.textContent=contenido;
        return el;
    }
    function historial(destino,filas) {
        if (!destino) return;
        destino.replaceChildren();
        ocultar(destino,true);
        const titulo=nodo('summary','nx-campo__etiqueta','Analítica previa · por fecha de muestra');
        destino.append(titulo);
        for (const g of grupos) {
            const {muestras,historicos,sinVinculo}=agrupar(filas,g);
            if (!muestras.length && !historicos.length && !sinVinculo) continue;
            ocultar(destino,false);
            destino.append(nodo('h5','',g));
            const conflicto = muestras.some(m=>m.conflicto);
            if (conflicto || sinVinculo) destino.append(nodo('p','nx-campo__aviso','Revisar muestras discordantes o referencias sin resultado. No se resuelven por orden de carga.'));
            const lista=nodo('ul');
            for (const dif of diferencias(muestras)) lista.append(nodo('li','',dif));
            if (lista.children.length) destino.append(lista);
            for (const s of [...muestras,...historicos]) {
                const prefijo = (s.conflicto?'Revisar discrepancia · ':'')+fechaVisible(s.fecha)+(s.hora?' '+s.hora:'')+
                    (s.id?' · '+s.id.slice(-8):' · histórico')+(s.visita?' · visita '+fechaVisible(s.visita):'');
                destino.append(nodo('p','nx-campo__ayuda',prefijo+' · '+s.items.map(i=>i.nombre+' '+i.literal).join(' · ')));
            }
        }
    }

    const activo = () => perfil.admiteAnalitica(root.HubTools.data.perfilLibro?.());
    function ocultar(el,estado) {
        el.hidden=estado;
        el.classList.toggle('hidden',estado);
    }
    const idLab = k=>'lab_'+k;
    const dato = k=>valor(idLab(k));
    const control = k=>porId(idLab(k));
    const grid = ()=>nodo('div','nx-formulario nx-formulario--estirar');
    const nuevaId = ()=>'M'+Array.from(crypto.getRandomValues(new Uint32Array(3)),n=>n.toString(36)).join('-');
    function campo(id,nombre,el) {
        const caja=nodo('div','nx-campo');
        const label=nodo('label','nx-campo__etiqueta',nombre);
        label.htmlFor=el.id=idLab(id);
        el.className='nx-campo__control';
        caja.append(label,el);
        return caja;
    }
    function opciones(id,nombre,lista,primera='Sin indicar') {
        const el=nodo('select');
        el.dataset.noCustomSelect='true';
        el.add(new Option(primera,''));
        for (const v of lista) el.add(new Option(v,v));
        return campo(id,nombre,el);
    }
    function entrada(k,nombre,tipo='number') {
        const el=nodo('input');
        el.type=tipo;
        if(tipo==='number') {el.min='0';el.step='any';}
        return campo(k,nombre,el);
    }
    function seccion(id,nombre) {
        const el=nodo('details','nx-tarjeta');
        el.id=id;
        el.append(nodo('summary','nx-campo__etiqueta',nombre));
        el.addEventListener('toggle',reajustar);
        return el;
    }
    function reajustar() {
        requestAnimationFrame(()=>root.HubTools.form?.ajustarPruebas?.());
    }
    function muestra(g) {
        const bloque=grid();
        bloque.append(entrada(g+'_Fecha',g==='Sangre'?'Fecha de extracción':'Fecha de recogida de orina','date'),
            entrada(g+'_Hora','Hora si consta','time'),opciones(g+'_Revisada_ID','Revisar sin repetir',[],'Sin referencia previa'));
        ocultar(bloque.lastChild,true);
        return bloque;
    }
    function grupoFlags(lista,nombre) {
        const bloque=nodo('fieldset','nx-campo');
        bloque.append(nodo('legend','nx-campo__etiqueta',nombre));
        const linea=nodo('div','nx-acciones');
        for(const k of lista) {
            const caja=nodo('label','nx-casilla nx-etiqueta');
            const check=nodo('input');
            check.type='checkbox';
            check.id=idLab(k);
            check.addEventListener('change',()=>{
                if (check.checked) for(const otra of lista)
                    if (k!==otra && (distinto(k)||distinto(otra))) control(otra).checked=false;
            });
            const t=etiqueta(k);
            caja.append(check,nodo('span','',t[0].toUpperCase()+t.slice(1)));
            linea.append(caja);
        }
        bloque.append(linea);
        return bloque;
    }
    function magnitud(m) {
        const titulo=m.nombre+(m.unidad?' · '+m.unidad:'');
        const caja = m.id ? porId(m.id).closest('.nx-campo') : entrada(m.valor,titulo);
        const original = m.id ? porId(m.id) : caja.querySelector('input');
        original.step='any';
        const estado=opciones(m.estado,'Resultado de '+m.nombre,
            m.grupo==='Orina'?lab.cotas:[...lab.cotas,...lab.estadosLab],'Valor exacto').querySelector('select');
        estado.setAttribute('aria-label','Tipo de resultado de '+m.nombre);
        const fila=nodo('div','nx-acciones');
        caja.querySelector('label').textContent=titulo;
        fila.append(estado,original);
        caja.append(fila);
        if(m.id) {
            const limite=entrada(m.valor,titulo).querySelector('input');
            limite.setAttribute('aria-label','Límite de '+m.nombre);
            limite.hidden=true;
            fila.append(limite);
        }
        estado.addEventListener('change',()=>{
            const limite=esLimite(estado.value);
            const sinCifra=lab.estadosLab.includes(estado.value);
            if (m.id) {
                const auxiliar=control(m.valor);
                if (limite && !original.hidden) auxiliar.value=original.value;
                if (!limite && original.hidden && !sinCifra) original.value=auxiliar.value;
                auxiliar.hidden=!limite;
                if (!limite) auxiliar.value='';
            }
            original.hidden=sinCifra || (!!m.id && limite);
            if (original.hidden) original.value='';
            original.dispatchEvent(new Event('input',{bubbles:true}));
            if (sinCifra && m.clave==='Filtrado') control('Filtrado_Metodo').value='';
            if (sinCifra && m.clave==='PCR') {
                porId('pcrUnit').value='';
                porId('pcrUnit').dispatchEvent(new Event('change',{bubbles:true}));
            }
            reajustar();
        });
        return caja;
    }
    function metodo() {
        const elegido=dato('Proteinuria_Metodo');
        for (const [k,v] of [['Proteinas_24h','24 h'],['Cociente_PC','Cociente']]) {
            const mostrar=elegido===v;
            ocultar(control(k).closest('.nx-campo'),!mostrar);
            if(!mostrar) {control(k).value='';control(k+'_Estado').value='';}
        }
        ocultar(control('Cociente_PC_Unidad').closest('.nx-campo'),elegido!=='Cociente');
        if(elegido!=='Cociente') control('Cociente_PC_Unidad').value='';
        reajustar();
    }
    let ultimoCip=null;
    function previo() {
        if (!activo() || !control('Acto_ID')) return;
        const cip=valor('idPaciente');
        if (ultimoCip===cip) return;
        ultimoCip=cip;
        const filas=cip ? root.HubTools.data.getPatientHistory(cip).allVisits : [];
        historial(porId('labAnterior'),filas);
        for (const g of grupos) {
            const sel=control(g+'_Revisada_ID');
            sel.length=1;
            for (const m of agrupar(filas,g).muestras) if (!m.conflicto) {
                const etiqueta=[fechaVisible(m.fecha),m.hora,m.id.slice(-8)].filter(Boolean).join(' · ');
                sel.add(new Option(etiqueta,m.id));
            }
            ocultar(sel.closest('.nx-campo'),sel.length===1);
        }
        reajustar();
    }
    function adaptar(dx) {
        const renal=porId('labRenal');
        if(renal) renal.open=dx==='les'||dx==='sjogren';
    }
    function recoger() {
        if (!activo() || !control('Acto_ID')) return undefined;
        const a={Acto_ID:dato('Acto_ID')};
        for (const m of lab.medidas) {
            const estado=dato(m.estado);
            const valorActual=m.id && !estado ? valor(m.id) : dato(m.valor);
            a[m.estado]=estado || (valorActual!==''?'Exacto':'');
            a[m.valor]=m.id && !esLimite(estado) ? '' : valorActual;
        }
        for(const k of [...lab.hem,...lab.sed]) a[k]=control(k).checked?'SI':'';
        for(const k of ['Filtrado_Metodo','Proteinuria_Metodo','Cociente_PC_Unidad']) a[k]=dato(k);
        for (const g of grupos) {
            const conDato=lab.medidas.some(m=>m.grupo===g && a[m.estado]) ||
                (g==='Sangre'?lab.hem.some(k=>a[k]):lab.sed.some(k=>a[k])||a.Proteinuria_Metodo);
            for (const k of ['Fecha','Hora','Revisada_ID']) a[g+'_'+k]=dato(g+'_'+k);
            if (conDato || a[g+'_Fecha'] || a[g+'_Hora']) a[g+'_ID']=dato(g+'_ID');
        }
        return a;
    }
    function validar() {
        if(!activo()) return [];
        const a=recoger();
        const d={pcrUnit:valor('pcrUnit')};
        for(const m of lab.medidas) if(m.id) d[m.dato]=valor(m.id);
        const error=lab.validar(a,d);
        if(error) return [error];
        if (porId('labCaptura').querySelector('input:invalid')) return ['Revisa los números y las fechas de la analítica'];
        for(const g of grupos) {
            const k=g+'_Revisada_ID';
            if (a[k] && !root.HubTools.data.getPatientHistory(valor('idPaciente')).allVisits
                .some(v=>v[g+'_ID']===a[k])) return ['Revisa la muestra y el paciente seleccionado'];
        }
        return [];
    }
    function iniciar() {
        const apartado=porId('pcrValue').closest('.pruebas-apartado');
        if (!activo()) {
            apartado.querySelector('h5').after(nodo('p','nx-campo__ayuda','La captura ampliada con fechas de muestra requiere la plantilla REU-08. Este libro conserva sus campos originales.'));
            return;
        }
        apartado.id='labCaptura';
        for(const id of ['pcrLes','vsgLes','pcrSjogren','vsgSjogren','hemogramaAlteracionesLes','sedimentoUrinarioLes','proteinuriaLes','creatininaLes',
            'otrosHallazgosAnaliticaLes','otrosHallazgosAnaliticaSjogren']) {
            const el=porId(id);
            if (el) { ocultar(el.closest('.nx-campo'),true); el.disabled=true; }
        }
        const previoLab=seccion('labAnterior','Analítica previa');
        ocultar(previoLab,true);
        const sangre=muestra('Sangre'), orina=muestra('Orina');
        const primeros=grid(), segundo=grid(), funcion=grid(), proteinas=grid();
        const unidad=porId('pcrUnit').closest('.nx-campo');
        const extras=seccion('labHemograma','Hemograma y lípidos');
        const renal=seccion('labRenal','Riñón y orina');
        for(const m of lab.medidas) {
            const destino=m.grupo==='Orina'?proteinas:['PCR','VSG'].includes(m.clave)?primeros:
                ['Creatinina','Filtrado'].includes(m.clave)?funcion:segundo;
            destino.append(magnitud(m));
            if (m.clave==='PCR') primeros.append(unidad);
        }
        extras.append(segundo,grupoFlags(lab.hem,'Alteraciones informadas'));
        funcion.append(opciones('Filtrado_Metodo','Método del filtrado si consta',lab.filtrados));
        proteinas.prepend(opciones('Proteinuria_Metodo','Cuantificación de proteinuria',lab.metodos));
        proteinas.append(opciones('Cociente_PC_Unidad','Unidad del cociente',lab.unidadesCociente));
        renal.append(funcion,orina,proteinas,grupoFlags(lab.sed,'Sedimento urinario'));
        const nota=porId('otrosHallazgosAnalitica').closest('.nx-campo');
        const otros=seccion('labObservaciones','Otros hallazgos');
        otros.append(nota);
        apartado.replaceChildren(nodo('h5','','Analítica'),nodo('p','nx-campo__ayuda',
            'Una muestra de sangre y una de orina por visita. Para revisar una anterior, selecciona su referencia sin copiar valores. Cada nueva recogida conserva su propia fecha.'),
            previoLab,sangre,primeros,extras,renal,otros);
        for(const k of ['Acto_ID','Sangre_ID','Orina_ID']) {
            const oculto=nodo('input');
            oculto.type='hidden'; oculto.id=idLab(k); oculto.value=nuevaId();
            apartado.append(oculto);
        }
        control('Proteinuria_Metodo').addEventListener('change',metodo);
        porId('idPaciente').addEventListener('input',previo);
        porId('idPaciente').addEventListener('change',previo);
        document.addEventListener('nx-formulario-listo',previo);
        metodo();
        adaptar(valor('diagnosticoPrimario'));
        previo();
    }
    root.HubTools.analiticaReuma=Object.freeze({iniciar,adaptar,previo,recoger,validar,resumen,historial,agrupar,diferencias});
})(globalThis);
