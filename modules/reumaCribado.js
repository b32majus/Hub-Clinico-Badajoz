// Datos del informe, nunca una decisión de aptitud o autorización.
(function(root) {
    const sero = ['Pendiente','Negativo','Positivo','Indeterminado','No precisa'];
    const tb = ['Pendiente','Negativo','Positivo','Positivo con profilaxis'];
    const viral = ['Pendiente','No reactivo','Reactivo','Indeterminado','No precisa'];
    const campos = [
        ['VHB_Resumen','VHB',sero],['VHC_AntiVHC','VHC',viral],['VIH_Cribado','VIH',viral],
        ['TB_IGRA','IGRA',[...tb,'Indeterminado','No válido','Limítrofe']],
        ['TB_Mantoux','Mantoux',[...tb,'No leído']]
    ];
    // Se mantienen las columnas previas, sin traducir marcadores a un resultado global.
    const columnas = ['VHB_HBsAg','VHB_AntiHBc','VHB_AntiHBs','VHC_AntiVHC','VIH_Cribado',
        'TB_IGRA','TB_IGRA_Profilaxis','TB_Mantoux','TB_Mantoux_Profilaxis','VHB_Resumen'];
    function montar() {
        const panel=document.getElementById('reuCribado');
        if(!panel)return;
        const titulo = document.createElement('h5');
        const icono = document.createElement('i');
        icono.className = 'fas fa-vials';
        icono.setAttribute('aria-hidden', 'true');
        titulo.append(icono, ' Serologías y tuberculosis');
        const formulario = document.createElement('div');
        formulario.className = 'nx-formulario';
        for (const [clave, nombre, lista] of campos) {
            const campo = document.createElement('div');
            campo.className = 'nx-campo';
            const etiqueta = document.createElement('label');
            etiqueta.className = 'nx-campo__etiqueta';
            etiqueta.textContent = nombre;
            const control = document.createElement('select');
            control.id = 'crib_' + clave;
            control.className = 'nx-campo__control';
            etiqueta.htmlFor = control.id;
            control.add(new Option('-- Sin dato --', ''));
            for (const valor of lista) control.add(new Option(valor, valor));
            campo.append(etiqueta, control);
            formulario.append(campo);
        }
        panel.replaceChildren(titulo, formulario);
    }
    function recoger(){
        const out={};
        for(const [k] of campos){
            const v=document.getElementById('crib_'+k)?.value || '';
            out[k]=v==='Positivo con profilaxis'?'Positivo':v;
            if(k.startsWith('TB_'))out[k+'_Profilaxis']=v==='Positivo con profilaxis'?'Sí':'';
        }
        return out;
    }
    function valores(f){
        return campos.map(([k,n,lista])=>{
            const p=f[k+'_Profilaxis']||'';
            const v=f[k]||'';
            if((p && (p!=='Sí'||v!=='Positivo'))||(v&&(!lista.includes(v)||v==='Positivo con profilaxis')))throw Error('Revisa el resultado de '+n);
            return [k,n,p?'Positivo con profilaxis':v,lista];
        });
    }
    function restaurar(f){
        for(const [k,n,v] of valores(f)){
            const el=document.getElementById('crib_'+k);
            el.value=v;
            el.dispatchEvent(new Event('change',{bubbles:true}));
        }
        const anteriores=columnas.slice(0,3).filter(k=>f[k]).map(k=>k.slice(4)+': '+f[k]);
        if(anteriores.length){
            const nota=document.createElement('p');
            nota.textContent='VHB · '+anteriores.join(' · ');
            document.getElementById('reuCribado').append(nota);
        }
    }
    function nota(f){
        return valores(f||{}).filter(([,n,v])=>v).map(([,n,v])=>n+': '+v).join(' · ');
    }
    const api={columnas,recoger,restaurar,nota,valores};
    if(typeof module!=='undefined'&&module.exports)module.exports=api;
    else { (root.HubTools ||= {}).cribado=api; montar(); }
})(globalThis);
