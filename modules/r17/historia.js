// Adaptación del puerto de visitas existente. El corte sólo incluye las decisiones conocidas.
(function(root) {
    'use strict';
    const activa = () => HubTools.data?.perfilLibro?.()?.version === 'reuma-r17';
    const fecha = valor => HubTools.reumaProfile.lab.fecha(valor);
    const dia = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid'}).format(new Date());
    const hojaDe = f => String(f?.pathology || f?.Diagnostico_Primario || '').toUpperCase();
    let cache = new Map(), carga;
    function convertir(fila) {
        const h = hojaDe(fila);
        const cols = HubTools.reumaR17.cabeceras[h];
        if (!cols) throw Error('Hoja de Reuma desconocida.');
        const limpia = Object.fromEntries(cols.map(k=>[k,fila[k] ?? '']));
        limpia.Fecha_Visita = fecha(limpia.Fecha_Visita);
        return R17Adaptador.deFila(h,limpia);
    }
    function cadena(filas) {
        const pares = new Map(filas.map(f=>[f.Acto_ID,f]));
        return R17Motor.ordenar(filas.map(convertir)).map(a=>pares.get(a.id));
    }
    function actos(fila) {
        const perfil = HubTools.data.perfilLibro();
        if (!activa() || !fila?.ID_Paciente || !fila.Acto_ID) throw Error('No hay acto R17 identificado.');
        if (perfil.carga !== carga) { cache=new Map(); carga=perfil.carga; }
        const hoja=hojaDe(fila), cip=fila.ID_Paciente, key=JSON.stringify([cip,hoja]);
        if (!cache.has(key)) {
            const todas=HubTools.data.getPatientHistory(cip).allVisits;
            const propias=todas.filter(f=>f.ID_Paciente===cip && hojaDe(f)===hoja);
            const ordered=R17Motor.ordenar(propias.map(convertir));
            cache.set(key,ordered);
        }
        const lista=cache.get(key), index=lista.findIndex(a=>a.id===fila.Acto_ID);
        if (index<0) throw Error('El acto no pertenece a esta historia.');
        return lista.slice(0,index+1);
    }
    function resolver(fila,fechaISO) {
        const lista=actos(fila);
        const limite=lista.at(-1);
        const diaEfecto=fechaISO || limite.fecha;
        return R17Motor.resolver(lista,diaEfecto,diaEfecto<limite.fecha ? undefined : limite.id);
    }
    function cronologia(fila) {
        const lista=actos(fila);
        const tipo={Biologicos:'biologico',FAMEs:'fame',Sistemicos:'sistemico',LocalesSjogren:'otro'};
        const acciones={Entrada:'Entrada',Ajustar:'Ajuste',Discontinuar:'Discontinuación',CancelarInicio:'Inicio cancelado',Prescribir:'Prescripción'};
        return lista.flatMap(a=>a.lineas.filter(l=>acciones[l.decision]).map(l=>({
            name:l.farmaco, dose:l.dosis, type:tipo[l.familia] || 'otro', startDate:a.fecha,
            accion:acciones[l.decision], reason:[l.motivo,l.efectiva && 'Efecto '+l.efectiva.split('-').reverse().join('/'),l.fin && 'Fin previsto '+l.fin.split('-').reverse().join('/'),
                'Episodio '+l.episodioId].filter(Boolean).join(' · ')
        })));
    }
    root.R17Historia=Object.freeze({activa,actos,resolver,cronologia,cadena,dia});
})(globalThis);
