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
        destino.open = false;
        destino.replaceChildren();
        const titulo = nodo('summary','nx-campo__etiqueta','Analítica previa');
        titulo.prepend(nodo('i','fas fa-history'));
        titulo.id = destino.id + '-titulo';
        destino.append(titulo);
        const marco = nodo('div','nx-tabla-marco reu-lab-marco');
        marco.setAttribute('role','region');
        marco.setAttribute('aria-labelledby',titulo.id);
        marco.tabIndex = 0;
        const tabla = nodo('table','nx-tabla nx-tabla--compacta reu-lab-tabla');
        tabla.append(nodo('caption','nx-solo-lector','Resultados por parámetro y fecha de muestra'));
        marco.append(tabla);
        const anteriores = nodo('details','reu-lab-anteriores');
        anteriores.append(nodo('summary','','Otras muestras'));
        const maximo = 3;
        let columnas = 0;
        const bloques = [];
        for (const grupo of grupos) {
            const {muestras,historicos,sinVinculo} = agrupar(filas,grupo);
            // Una fecha no identifica una muestra. Tampoco una visita sin fecha de extracción.
            const todas = muestras.concat(historicos).sort((a,b) =>
                (b.fecha + b.hora).localeCompare(a.fecha + a.hora));
            const dias = new Map();
            for (const m of todas) {
                if (!dias.has(m.fecha)) dias.set(m.fecha,[]);
                dias.get(m.fecha).push(m);
            }
            const ambiguo = m => dias.get(m.fecha).some(o =>
                o !== m && (!o.hora || !m.hora || o.hora === m.hora));
            const avisos = [];
            if (muestras.some(m=>m.conflicto)) avisos.push('Hay resultados discordantes para la misma muestra.');
            if (sinVinculo) avisos.push('Hay referencias sin resultado asociado.');
            if (todas.some(m=>m.fecha && ambiguo(m))) avisos.push('No consta el orden de algunas muestras del mismo día.');
            if (avisos.length) destino.append(nodo('p','nx-campo__aviso',grupo + ' · ' + avisos.join(' ')));
            if (!todas.length) continue;
            const visibles = todas.slice(0,maximo);
            columnas = Math.max(columnas,visibles.length);
            const cuerpo = nodo('tbody');
            cuerpo.dataset.grupo = grupo;
            const cabecera = cuerpo.insertRow();
            const tipo = nodo('th','',grupo);
            tipo.id = destino.id + '-' + grupo;
            tipo.scope = 'rowgroup';
            cabecera.append(tipo);
            const fechas = visibles.map((m,i)=>{
                const th = nodo('th','',m.fecha ? fechaVisible(m.fecha) : 'Sin fecha de muestra');
                th.scope = 'col';
                th.id = tipo.id + '-fecha-' + i;
                const notas = [];
                if (m.fecha && m.hora && dias.get(m.fecha).length > 1) notas.push(m.hora);
                if (!m.fecha && m.visita) notas.push('Visita ' + fechaVisible(m.visita));
                if (ambiguo(m)) notas.push('Muestra ' + (dias.get(m.fecha).indexOf(m) + 1));
                if (notas.length) th.append(nodo('span','reu-lab-detalle',notas.join(' · ')));
                if (m.conflicto) th.append(nodo('span','reu-lab-conflicto','Discordancia'));
                cabecera.append(th);
                return th.id;
            });
            const nombres = new Set(visibles.flatMap(m=>m.items.map(item=>item.nombre)));
            for (const nombre of nombres) {
                const fila = cuerpo.insertRow();
                const parametro = nodo('th','',nombre);
                parametro.id = tipo.id + '-fila-' + fila.sectionRowIndex;
                parametro.scope = 'row';
                fila.append(parametro);
                const datos = visibles.map(m=>m.items.find(item=>item.nombre === nombre));
                const ultimo = datos.findIndex(Boolean);
                visibles.forEach((m,i)=>{
                    const celda = nodo('td','nx-tabla__num');
                    celda.setAttribute('headers',[tipo.id,parametro.id,fechas[i]].join(' '));
                    const dato = datos[i];
                    if (!dato) {
                        celda.textContent = '—';
                        celda.setAttribute('aria-label','Sin dato');
                    } else if (i === ultimo && m.fecha && !m.conflicto && !ambiguo(m)) {
                        celda.append(nodo('strong','',dato.literal));
                    } else celda.textContent = dato.literal;
                    fila.append(celda);
                });
            }
            bloques.push(cuerpo);
            if (todas.length > maximo) {
                const lista = nodo('ul');
                for (const m of todas.slice(maximo)) {
                    const fecha = [fechaVisible(m.fecha),m.hora,m.visita && 'visita ' + fechaVisible(m.visita),
                        m.conflicto && 'discordancia'].filter(Boolean).join(' · ');
                    const li = nodo('li','',grupo + ' · ' + fecha + ' · ' +
                        m.items.map(item=>item.nombre + ' ' + item.literal).join(' · '));
                    lista.append(li);
                }
                anteriores.append(lista);
            }
        }
        // Cada grupo lleva su propia cabecera de fechas, incluso si hay menos muestras de orina.
        for (const cuerpo of bloques) {
            const faltan = columnas + 1 - cuerpo.rows[0].cells.length;
            if (faltan) for (const fila of cuerpo.rows) {
                const espacio = fila.insertCell();
                espacio.colSpan = faltan;
                espacio.setAttribute('aria-hidden','true');
            }
            tabla.append(cuerpo);
        }
        if (columnas) destino.append(marco);
        if (anteriores.childElementCount > 1) {
            anteriores.addEventListener('toggle',reajustar);
            destino.append(anteriores);
        }
        ocultar(destino,destino.childElementCount === 1);
    }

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
    // REU-09.2B. Los controles antiguos solo existen al releer un acto cerrado.
    const lectura = () => document.documentElement.classList.contains('reu-consulta');
    function muestra(g) {
        const bloque=grid();
        bloque.append(entrada(g+'_Fecha',g==='Sangre'?'Fecha de extracción':'Fecha de recogida de orina','date'));
        if (lectura()) {
            bloque.append(entrada(g+'_Hora','Hora si consta','time'),
                opciones(g+'_Revisada_ID','Muestra revisada',[],'Sin referencia previa'));
        }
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
        caja.querySelector('label').textContent=titulo;
        return caja;
    }
    // REU-24A. En consulta solo se lee el acto: cifra exacta en su input o literal fiel.
    function mostrar(f) {
        const r = registro(f);
        for (const m of lab.medidas) {
            const original = porId(m.id || idLab(m.valor));
            if (!original) continue;
            const caja = original.closest('.nx-campo');
            const estado = texto(f[m.estado]);
            const medida = medicion(r,m);
            const valorExacto = texto(m.id ? exacto(f,m) : f[m.valor]);
            const conLiteral = !!medida && ((estado !== '' && estado !== 'Exacto') || !lab.numero(valorExacto));
            const salidaId = idLab(m.clave)+'_literal';
            let salida = porId(salidaId);
            if (conLiteral) {
                original.hidden = true;
                original.value = '';
                if (!salida && caja) {
                    salida = document.createElement('output');
                    salida.id = salidaId;
                    caja.append(salida);
                }
                if (salida) {
                    salida.textContent = medida.literal;
                    salida.hidden = false;
                }
            } else {
                original.hidden = false;
                original.value = medida ? valorExacto.replace(',', '.') : '';
                if (salida) {
                    salida.textContent = '';
                    salida.hidden = true;
                }
            }
        }
    }
    function metodo() {
        const elegido=dato('Proteinuria_Metodo');
        for (const [k,v] of [['Proteinas_24h','24 h'],['Cociente_PC','Cociente']]) {
            ocultar(control(k).closest('.nx-campo'),elegido!==v);
            if(!lectura() && elegido!==v) control(k).value='';
        }
        ocultar(control('Cociente_PC_Unidad').closest('.nx-campo'),elegido!=='Cociente');
        if(!lectura() && elegido!=='Cociente') control('Cociente_PC_Unidad').value='';
        reajustar();
    }
    let ultimoCip=null;
    function previo() {
        if (lectura() || !control('Acto_ID')) return;
        const cip=valor('idPaciente');
        if (ultimoCip===cip) return;
        ultimoCip=cip;
        const filas=cip ? root.HubTools.data.getPatientHistory(cip).allVisits : [];
        historial(porId('labAnterior'),filas);
        reajustar();
    }
    function adaptar(dx) {
        const renal=porId('labRenal');
        if (!renal) return;
        renal.open=dx==='les'||dx==='sjogren';
        // Una visita anterior de otra patología puede contener proteinuria.
        const aplica=dx==='les' || lectura();
        const bloque=porId('labProteinuria');
        ocultar(bloque,!aplica);
        for (const el of bloque.querySelectorAll('input,select')) {
            el.disabled=!aplica;
            if (!aplica) el.value='';
        }
        metodo();
    }
    function recoger() {
        if (!control('Acto_ID')) return undefined;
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
        const a=recoger();
        const d={pcrUnit:valor('pcrUnit')};
        for(const m of lab.medidas) if(m.id) d[m.dato]=valor(m.id);
        const error=lab.validar(a,d);
        if(error) return [error];
        if (porId('labCaptura').querySelector('input:invalid')) return ['Revisa los números y las fechas de la analítica'];
        return [];
    }
    function iniciar() {
        const apartado=porId('pcrValue').closest('.pruebas-apartado');
        apartado.id='labCaptura';
        for(const id of ['pcrLes','vsgLes','pcrSjogren','vsgSjogren','hemogramaAlteracionesLes','sedimentoUrinarioLes','proteinuriaLes','creatininaLes',
            'otrosHallazgosAnaliticaLes','otrosHallazgosAnaliticaSjogren']) {
            const el=porId(id);
            if (el) { ocultar(el.closest('.nx-campo'),true); el.disabled=true; }
        }
        const previoLab=seccion('labAnterior','Analítica previa');
        ocultar(previoLab,true);
        const sangre=muestra('Sangre'), orina=muestra('Orina');
        const primeros=lectura()?grid():sangre, segundo=grid(), funcion=grid(), proteinas=grid();
        proteinas.id='labProteinuria';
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
        if (lectura()) funcion.append(opciones('Filtrado_Metodo','Método del filtrado si consta',lab.filtrados));
        proteinas.prepend(opciones('Proteinuria_Metodo','Cuantificación de proteinuria',lab.metodos));
        proteinas.append(opciones('Cociente_PC_Unidad','Unidad del cociente',lab.unidadesCociente));
        renal.append(funcion,orina,proteinas,grupoFlags(lab.sed,'Sedimento urinario'));
        const nota=porId('otrosHallazgosAnalitica').closest('.nx-campo');
        apartado.replaceChildren(nodo('h5','','Analítica'),previoLab,sangre);
        if (!lectura() && root.ReumaImportar) root.ReumaImportar(apartado,lab);
        if (lectura()) apartado.append(primeros);
        apartado.append(extras,renal);
        const decorar = () => {
            for (const titulo of apartado.querySelectorAll('h5, details[id] > summary')) {
                if (titulo.querySelector('i')) continue;
                const tipo = {labAnterior:'history',labHemograma:'tint',labRenal:'vial',labObservaciones:'comment-medical'}[titulo.parentElement.id] || 'flask';
                const icono = nodo('i','fas fa-'+tipo);
                icono.setAttribute('aria-hidden','true');
                titulo.prepend(icono);
            }
        };
        decorar();
        previoLab.addEventListener('toggle',decorar);
        if (lectura()) {
            const otros=seccion('labObservaciones','Otros hallazgos');
            otros.append(nota);
            apartado.append(otros);
        } else {
            nota.querySelector('label').textContent='Otros hallazgos';
            apartado.append(nota);
        }
        for(const k of ['Acto_ID','Sangre_ID','Orina_ID']) {
            const oculto=nodo('input');
            oculto.type='hidden'; oculto.id=idLab(k); oculto.value=nuevaId();
            apartado.append(oculto);
        }
        control('Proteinuria_Metodo').addEventListener('change',metodo);
        porId('idPaciente').addEventListener('input',previo);
        porId('idPaciente').addEventListener('change',previo);
        document.addEventListener('nx-formulario-listo',previo);
        adaptar(valor('diagnosticoPrimario'));
        previo();
    }
    root.HubTools.analiticaReuma=Object.freeze({iniciar,adaptar,previo,mostrar,recoger,validar,resumen,historial,agrupar,diferencias});
})(globalThis);
