// R17 · Los resultados de la visita y las referencias históricas tienen orígenes distintos.
(function () {
    'use strict';
    const porId = id => document.getElementById(id);
    const referencias = new Map();
    const flags = {comorbilidad:'sinCambiosComorbilidades',extraArticular:'sinCambiosManifestaciones'};
    const modos = ['nad','nat'];
    const aps = { dapsaNAD68:68, dapsaNAT66:66 };
    function iniciar(actualizar) {
        if (!window.R17Historia?.activa()) return;
        const zona = document.querySelector('.homunculus-scores');
        if(!zona || porId('nadNegativo')) return;
        const fila = document.createElement('div');
        fila.style.cssText='display:flex;flex-wrap:wrap;gap:8px 18px;font-size:13px;margin:6px 0 12px';
        for(const modo of modos) {
            const etiqueta = document.createElement('label');
            etiqueta.className='nx-casilla';
            const confirmar = document.createElement('input');
            confirmar.type='checkbox';
            confirmar.id=modo+'Negativo';
            confirmar.addEventListener('change',actualizar);
            etiqueta.append(confirmar,modo==='nad'?'Sin dolor (NAD 0)':'Sin tumefacción (NAT 0)');
            fila.append(etiqueta);
        }
        zona.after(fila);
        for(const [id,max] of Object.entries(aps)) {
            const el=porId(id);
            if(!el)continue;
            el.readOnly=true;
            el.min='0'; el.max=String(max); el.step='1';
            el.placeholder='Sin explorar';
        }
        const nota=document.createElement('p');
        nota.className='info-note';
        nota.textContent='DAPSA y MDA toman los recuentos del homúnculo. Las caderas solo cuentan para dolor.';
        porId('dapsaSection')?.querySelector('h5')?.after(nota);
        for(const id of Object.values(flags)) {
            const c=porId(id);
            if(c){ c.disabled=true; c.title='Sin valoración previa del bloque'; }
        }
        adaptar(porId('diagnosticoPrimario')?.value);
    }
    function adaptar(dx) {
        if (!window.R17Historia?.activa()) return;
        const admite=['aps','espa'].includes(dx);
        for(const el of document.querySelectorAll('.score-dactilitis,[data-mode="dactilitis"]')) el.style.display=admite?'':'none';
        if(!admite){
            for(const id of ['entesitisSection','entesitisTitle']) if(porId(id))porId(id).style.display='none';
            if(document.querySelector('[data-mode="dactilitis"].active')) document.querySelector('[data-mode="nad"]')?.click();
            const h=HubTools.homunculus;
            if(h?.getHomunculusData?.()?.dactilitis.length) h.setHomunculusData({dactilitis:[]});
            document.querySelectorAll('#entesitisSection input[type="checkbox"]').forEach(c=>c.checked=false);
            if(porId('otrasEntesitis')) porId('otrasEntesitis').value='';
            if(window.NexusBloqueNinguna?.estado('entesitis')==='SI') window.NexusBloqueNinguna.marcar('entesitis',false);
        }
        if(dx!=='aps')for(const id of Object.keys(aps)) if(porId(id))porId(id).value='';
    }
    function vincular(nombre,bloque,entradas,estados) {
        if (!window.R17Historia?.activa()) return;
        const check=porId(flags[nombre]);
        if(!check)return;
        check.checked=false;
        check.disabled=!estados.some(s=>s==='SI'||s==='NO');
        check.title=check.disabled?'Sin valoración previa del bloque':'';
        const ref={check,entradas,estados};
        referencias.set(nombre,ref);
        check.onchange=()=>{
            if(!check.checked || check.disabled)return;
            const sinPositivos=!estados.includes('SI');
            window.NexusBloqueNinguna.marcar(nombre,sinPositivos);
            entradas.forEach(({control},i)=>control.classList.toggle('active',estados[i]==='SI'));
        };
        if(!bloque.dataset.r17Cambios){
            bloque.dataset.r17Cambios='1';
            bloque.addEventListener('click',e=>{
                if(e.target.closest('.toggle-btn,.nx-bloque__ninguna')) check.checked=false;
            },true);
        }
    }
    function validar(){
        if (!window.R17Historia?.activa()) return;
        const errores=[];
        if(porId('diagnosticoPrimario')?.value==='aps') {
            for(const [id,max] of Object.entries(aps)){
                const c=porId(id);
                if(c&&!c.validity.valid) errores.push(id.slice(5)+' debe ser un entero entre 0 y '+max+'.');
            }
        }
        return errores;
    }
    function completar(fila,datos){
        const errores=validar();
        if(errores.length)throw Error(errores.join(' '));
        for(const [nombre,{check,entradas,estados}] of referencias){
            if(!check.checked || check.disabled)continue;
            entradas.forEach(({columna},i)=>{
                if(columna in fila || columna!=='Comorbilidad_Gota' || datos.diagnosticoPrimario==='aps')
                    fila[columna]=['SI','NO'].includes(estados[i])?estados[i]:'';
            });
        }
        const dx=porId('diagnosticoPrimario')?.value;
        for(const modo of modos) {
            const clave=modo.toUpperCase();
            const lista=datos[modo] || [];
            const explorado=lista.length>0 || porId(modo+'Negativo')?.checked;
            // R17 mantiene los totales del subconjunto de 28. Los campos DAPSA
            // conservan por separado el recuento completo de APs.
            const seleccion = new Set(lista);
            const mapa = HubTools.homunculus;
            for (const id of mapa.ARTICULATIONS) {
                const columna=clave+'_'+id.replace(/-/g,'_');
                if (columna in fila) fila[columna]=explorado ? (seleccion.has(id)?'SI':'NO') : '';
            }
            const total28=mapa.DAS28_ARTICULATIONS.filter(id=>seleccion.has(id)).length;
            fila[clave+'_Total']=explorado?String(total28):'';
            if(dx==='ar')fila[clave+'28']=fila[clave+'_Total'];
        }
        if(dx==='aps')for(const id of Object.keys(aps)) fila['DAPSA_'+id.slice(5)]=porId(id).value;
        return fila;
    }
    window.R17Clinica={iniciar,adaptar,vincular,validar,completar};
})();
