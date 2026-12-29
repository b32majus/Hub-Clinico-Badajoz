// R09. El informe y su previsualización solo existen en el diálogo de la visita.
(function () {
    'use strict';
    const id = key => document.getElementById(key);
    const field = m => id(m.id || 'lab_'+m.valor);
    const unit = key => key==='PCR' ? id('pcrUnit') : key==='Cociente_PC' ? id('lab_Cociente_PC_Unidad') : null;
    const date = group => id('lab_'+group+'_Fecha');
    const el = (tag,text,cls) => {
        const node=document.createElement(tag);
        if (text) node.textContent=text;
        if (cls) node.className=cls;
        return node;
    };
    function button(text,action,secondary=true) {
        const b=el('button',text,'nx-boton'+(secondary?' nx-boton--secundario':''));
        b.type='button';
        b.onclick=action;
        return b;
    }
    // PDF.js 5.4.624 incluido en vendor. Nunca cargar recursos del informe.
    async function readPDF(file) {
        if (file.size>12*1024*1024) throw Error();
        const pdf=await import('../vendor/pdfjs/pdf.min.mjs');
        pdf.GlobalWorkerOptions.workerSrc=new URL('vendor/pdfjs/pdf.worker.min.mjs',document.baseURI).href;
        const task=pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,useWasm:false});
        try {
            const doc=await task.promise;
            if(doc.numPages>30) throw Error();
            let text='';
            for(let n=1;n<=doc.numPages;n++){
                const page=await doc.getPage(n);
                const {items}=await page.getTextContent();
                let y;
                for(const item of items) {
                    if(!item.transform) continue;
                    const top=item.transform[5];
                    if(y!==undefined && Math.abs(y-top)>2) text+='\n';
                    text+=item.str+(item.hasEOL?'\n':' ');
                    y=top;
                }
                text+='\n';
                if(text.length>200000) throw Error();
            }
            return text.trim();
        } finally { await task.destroy(); }
    }
    function openReader(lab) {
        const identity=()=>[id('idPaciente').value,id('diagnosticoPrimario').value,id('lab_Acto_ID').value].join('|');
        const origin=identity(), les=id('diagnosticoPrimario').value==='les';
        const dialog=el('dialog',null,'reu-import');
        dialog.setAttribute('aria-label','Incorporar analítica');
        const status=el('p');
        status.setAttribute('role','status');
        const close=button('Cancelar',()=>dialog.close());
        dialog.onclose=()=>dialog.remove();
        document.body.append(dialog);
        function input(){
            const text=el('textarea',null,'nx-campo__control');
            text.placeholder='Pega los resultados con su unidad y la fecha de extracción o recogida';
            text.setAttribute('aria-label','Texto de la analítica');
            text.maxLength=200000;
            const file=el('input');
            file.type='file'; file.accept='.pdf,application/pdf';
            file.setAttribute('aria-label','Informe PDF');
            const review=button('Revisar resultados',()=>preview(text.value),false);
            file.onchange=async()=>{
                if(!file.files.length) return;
                review.disabled=file.disabled=text.disabled=true;
                text.value='';
                status.textContent='Leyendo PDF…';
                try { text.value=await readPDF(file.files[0]); } catch { text.value=''; }
                status.textContent=text.value?'Comprueba el texto extraído antes de continuar.':'No se pudo extraer texto. Usa un PDF con texto o pega los resultados.';
                review.disabled=file.disabled=text.disabled=false;
                file.value='';
            };
            status.textContent='';
            dialog.replaceChildren(el('h3','Incorporar analítica'),el('p','Pega el texto o elige un PDF de hasta 12 MB y 30 páginas. El informe se procesa en este navegador.'),file,text,status,footer(close,review));
        }
        function footer(...buttons){
            const row=el('div',null,'reu-import-actions');
            row.append(...buttons);
            return row;
        }
        function preview(text){
            const candidates=window.ReumaLector.parse(text,les);
            if(!candidates.length){status.textContent='No se identificaron resultados. Comprueba el texto o utiliza el formulario manual.';return;}
            const rows=[], list=el('div');
            const preexisting=new Set(lab.medidas.filter(m=>field(m).value!=='').map(m=>m.grupo));
            const method=id('lab_Proteinuria_Metodo');
            for(const c of candidates) {
                const m=lab.medidas.find(x=>x.clave===c.key);
                const line=el('div',null,'reu-import-line');
                const desc=el('div');
                desc.append(el('strong',m?.nombre||c.key||'Sin correspondencia'),el('small',c.source));
                line.append(desc);
                list.append(line);
                let reason=c.reason;
                const mode=m?.grupo==='Orina' ? (c.key==='Cociente_PC'?'Cociente':'24 h') : '';
                if(!reason && mode && method.value && method.value!==mode) reason='Revisar el método de proteinuria en la visita.';
                if(m && c.date && date(m.grupo).value && date(m.grupo).value!==c.date) reason='Fecha distinta de la muestra de la visita.';
                if(reason || !m) {line.append(el('span',reason||'Sin destino','reu-import-note'));continue;}
                const target=field(m), u=unit(c.key), current=target.value;
                const oldUnit=u?u.value:m.unidad;
                const check=el('input'); check.type='checkbox';
                check.setAttribute('aria-label','Incorporar '+m.nombre);
                const value=el('input',null,'nx-campo__control');
                value.type='number'; value.step='any'; value.min='0'; value.value=c.value;
                value.setAttribute('aria-label','Resultado de '+m.nombre);
                const proposed=el('div');
                proposed.append(value,el('small',c.unit+' · '+(c.date?c.date.split('-').reverse().join('/'):'Sin fecha de muestra')));
                const existing=current!==''||u?.value;
                const same=current!=='' && Number(current)===Number(c.value) && oldUnit===c.unit;
                const label=el('label',same?' Ya registrado':existing?' Sustituir '+current+' '+oldUnit:' Incorporar');
                label.prepend(check);
                const confirmDate=c.date && !date(m.grupo).value && preexisting.has(m.grupo);
                if(confirmDate) proposed.append(el('small','La fecha se aplicará también a los datos ya escritos de esta muestra.','reu-import-note'));
                if(!c.date && date(m.grupo).value) proposed.append(el('small','Se usará la fecha de la muestra de la visita.','reu-import-note'));
                check.checked=!existing && !confirmDate && !!c.date && candidates.filter(x=>x.key===c.key).length===1;
                value.oninput=()=>{check.checked=false;label.lastChild.textContent=existing?' Sustituir '+current+' '+oldUnit:' Incorporar';};
                line.append(proposed,label);
                rows.push({m,c,check,value,target,u,mode});
            }
            status.textContent='';
            function apply(){
                const selected=rows.filter(r=>r.check.checked);
                const keys=new Set(), samples=new Map(), writes=new Map();
                if(!selected.length){status.textContent='Selecciona los resultados que quieras incorporar.';return;}
                if(origin!==identity() || document.documentElement.classList.contains('reu-consulta')){dialog.close();return;}
                for(const {m,c,value,target,u,mode} of selected){
                    const group=m.grupo, sample=[c.date,c.sampleId].join('|');
                    if(keys.has(c.key) || (samples.has(group) && samples.get(group)!==sample) || (mode && writes.has(method))){
                        status.textContent='Elige una sola muestra por grupo y un resultado por parámetro. Solo cabe un método de proteinuria.';return;
                    }
                    if(!value.value || !value.checkValidity() || target.disabled || (u && !Array.from(u.options).some(o=>o.value===c.unit))){
                        status.textContent='Revisa el resultado y la unidad de '+m.nombre;return;
                    }
                    keys.add(c.key);samples.set(group,sample);
                    if(mode) writes.set(method,mode);
                    if(c.date) writes.set(date(group),c.date);
                    if(u) writes.set(u,c.unit);
                    writes.set(target,value.value);
                }
                for(const [node,next] of writes){
                    if(node.value===next) continue;
                    node.value=next;
                    for(const name of ['input','change']) node.dispatchEvent(new Event(name,{bubbles:true}));
                }
                dialog.close();
            }
            dialog.replaceChildren(el('h3','Revisar resultados'),el('p','Comprueba la muestra y marca solo los valores que quieras incorporar. Los resultados sin fecha requieren selección manual.'),list,status,footer(close,button('Otro informe',input),button('Aplicar selección',apply,false)));
        }
        input();
        dialog.showModal();
    }
    window.ReumaImportar=(section,lab)=>{
        const trigger=button('Importar analítica',()=>openReader(lab));
        trigger.classList.add('nx-boton--pequeno');
        const icon=el('i',null,'fas fa-file-import'); icon.setAttribute('aria-hidden','true'); trigger.prepend(icon);
        const flask=el('i',null,'fas fa-flask'); flask.setAttribute('aria-hidden','true'); section.querySelector('h5').prepend(flask);
        section.querySelector('h5').append(trigger);
    };
})();
