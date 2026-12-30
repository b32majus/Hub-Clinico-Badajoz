// Adaptación de lectura y escritura para la revisión R17. Mantiene la frontera TXT.
(function(root){
    'use strict';
    function proyectar(datos,hoja,fila){
        const perfil=HubTools.data.perfilLibro(),R=HubTools.reumaR17,P=HubTools.reumaProfile;
        if(!R.hojas.includes(hoja)||!perfil.canonico?.[hoja])throw Error('Revisa el orden de las columnas de '+hoja+'.');
        if(datos.medicacion?.error||!datos.medicacion?.r17)throw Error(datos.medicacion?.error||'Falta la lectura del tratamiento de esta visita.');
        // Mantener la validación del formulario, analítica y bloques específicos de la base.
        // Las líneas y previos se proyectan exclusivamente con T2C.
        const salida=P.proyectarVisita(hoja,{...datos,medicacion:{lineas:[],observaciones:''}},fila);
        if(salida.error)throw Error(salida.error);
        const cols=P.tratamiento.cabeceras, v=salida.fila.split('\t');
        if(cols.length!==v.length)throw Error('Longitud del bloque clínico incorrecta.');
        const origen=Object.fromEntries(cols.map((n,i)=>[n,v[i]]));
        const reservadas=new Set(['Acto_ID','Acto_Anterior_ID','ID_Paciente','Profesional','Nombre_Paciente','Fecha_Visita','Medicacion_Observaciones','Medicacion_Lineas']);
        const extras={};
        for(const n of R.cabeceras[hoja]){
            if(reservadas.has(n)||/^(Med|Previo)_/.test(n))continue;
            // Las marcas ampliadas se proyectan directamente en R17Clinica.completar.
            if(hoja==='APS' && R.art03Columnas.includes(n)){ extras[n]=''; continue; }
            const valor=origen[n==='AF_Espondiloartritis'?'AF_Artritis':n];
            if(valor===undefined)throw Error('No se encuentra el origen de '+n);
            extras[n]=['NA','ND','---','N/A'].includes(valor)?'':valor;
        }
        R17Clinica.completar(extras,datos);
        const {lineas,previos,anteriorId}=datos.medicacion.r17;
        const acto={hoja,extras,anteriorId:anteriorId||'',lineas,previos,id:datos.analiticaManual.Acto_ID,
            fecha:datos.fechaVisita,cip:datos.idPaciente.trim(),nombre:datos.nombrePaciente||'',
            profesional:datos.profesional,observaciones:datos.medicacion.observaciones};
        const filas=HubTools.data.getPatientHistory(acto.cip).allVisits.filter(f=>f.pathology===hoja.toLowerCase());
        const lista=filas.length?R17Historia.actos(R17Historia.cadena(filas).at(-1)):[];
        if((lista.at(-1)?.id||'')!==acto.anteriorId)throw Error('Elige el seguimiento de la última visita de esta patología.');
        R17Motor.resolver([...lista,acto],acto.fecha);
        const registro=R17Adaptador.aFila(acto);
        const tsv=R.paraPegado(perfil,hoja,registro);
        return tsv;
    }
    root.R17Puente=Object.freeze({proyectar});
    document.addEventListener('DOMContentLoaded',()=>{
        const btn=document.getElementById('r17Demo');
        if(!btn)return;
        btn.onclick=async()=>{
            btn.disabled=true;
            try {
                const f=await fetch('data/ReumaNEXus_R17_DEMO.xlsx',{cache:'no-store'});
                if(!f.ok)throw Error('No se pudo abrir el libro de ejemplo.');
                await root.r17CargarDemo(new File([await f.blob()],'ReumaNEXus_R17_DEMO.xlsx'));
            }catch(e){alert(e.message)}finally{btn.disabled=false}
        };
    });
})(globalThis);
