// REU-R17 T2C. Transporte de un acto. No resuelve vigencia, no genera bajas ni asigna fechas.
(function (root) {
    'use strict';
    const acto = {
        id:'Acto_ID', anteriorId:'Acto_Anterior_ID', fecha:'Fecha_Visita',
        cip:'ID_Paciente', profesional:'Profesional', nombre:'Nombre_Paciente',
        observaciones:'Medicacion_Observaciones'
    };
    const previo = {
        familia:'Familia', farmaco:'Farmaco', principio:'Principio', dosis:'Dosis',
        via:'Via', pauta:'Pauta', pautaOtro:'Pauta_Otro', motivo:'Motivo'
    };
    const med = {
        episodioId:'Episodio_ID', familia:'Familia', farmaco:'Prescrito_Farmaco',
        principio:'Prescrito_Principio', registro:'Prescrito_Registro', dosis:'Prescrito_Dosis',
        via:'Prescrito_Via', pauta:'Prescrito_Pauta', pautaOtro:'Prescrito_Pauta_Otro',
        induccion:'Prescrito_Induccion', decision:'Decision', adherencia:'Adherencia',
        motivo:'Motivo', efectos:'Efectos_Adversos', detalle:'Detalle_Efectos', fh:'Solicitud_FH',
        efectiva:'Fecha_Efectiva', cantidad:'Duracion_Cantidad', unidad:'Duracion_Unidad', fin:'Fin_Previsto'
    };
    const decisiones = new Set(['','Entrada','Prescribir','Ajustar','Mantener','Discontinuar','CancelarInicio']);
    const texto = v => {
        if (v == null) return '';
        if (typeof v === 'string' || Number.isFinite(v)) return String(v);
        throw Error('R17 · Valor de celda inválido.');
    };
    function exigir(ok, motivo) {
        if (!ok) throw Error('R17 · '+motivo);
    }
    function contrato(hoja) {
        const r = root.HubTools?.reumaR17;
        exigir(r?.hojas.includes(hoja), 'Revisa la hoja y la carga del diccionario.');
        return r;
    }
    function grupos(hoja) {
        const campos = hoja === 'SJOGREN' ? {...med, finalidad:'Finalidad'} : med;
        return [['lineas','Med',18,campos],['previos','Previo',9,previo]];
    }
    function validar(a) {
        for (const k of ['cip','id','fecha']) {
            exigir(typeof a[k] === 'string' && a[k].trim(), 'Falta '+acto[k]+' en texto.');
        }
        exigir(a.id !== a.anteriorId, 'El acto no puede referirse a sí mismo.');
        const vistos = new Map();
        for (const [k,,max] of grupos(a.hoja)) {
            const lista = a[k] ?? [];
            exigir(Array.isArray(lista) && lista.length <= max, 'Máximo de '+max+' posiciones en '+k+'.');
            for (const l of lista) {
                exigir(l && (['Sistemicos','FAMEs','Biologicos'].includes(l.familia) ||
                    (a.hoja==='SJOGREN' && l.familia==='LocalesSjogren')), 'Familia no válida en '+k+'.');
                if (k==='previos') {
                    exigir(texto(l.farmaco).trim(), 'Falta el fármaco de un tratamiento previo.');
                    continue;
                }
                exigir(typeof l.episodioId==='string' && l.episodioId.trim(), 'Falta el identificador de episodio.');
                const d = l.decision ?? '';
                if (['Entrada','Prescribir','Ajustar'].includes(d)) exigir(texto(l.farmaco).trim(),'Falta identificar el medicamento.');
                exigir(!l.fh || (l.familia!=='LocalesSjogren' && (d==='Discontinuar'
                    ? l.fh==='Discontinuación' : ['Ajustar','Prescribir'].includes(d) && ['Inicio','Switch'].includes(l.fh))),
                    'La solicitud a Farmacia no corresponde a esta decisión.');
                exigir(!l.adherencia || d==='Mantener','Adherencia sin decisión de mantener.');
                exigir(!l.detalle || l.efectos==='Sí','Para registrar el detalle, confirma los efectos adversos.');
                exigir(!(l.motivo==='Efectos adversos' && l.efectos==='No'),'Revisa el motivo y los efectos adversos.');
                exigir(!l.efectiva || ['Entrada','Prescribir','Ajustar','Discontinuar'].includes(d),'Fecha efectiva sin cambio.');
                exigir((l.pauta==='OTRO')===!!texto(l.pautaOtro).trim(),'Revisa el detalle de otra pauta.');
                exigir(decisiones.has(d), 'Decisión no reconocida.');
                exigir(!l.finalidad || a.hoja==='SJOGREN', 'Finalidad solo se admite en Sjögren.');
                exigir(d!=='Entrada' || (!a.anteriorId && !l.fh), 'Entrada solo al inicio y sin solicitud a Farmacia.');
                const cantidad = texto(l.cantidad);
                exigir(['DIAS','MESES'].includes(l.unidad) ? /^[1-9]\d*$/.test(cantidad) && Number.isSafeInteger(+cantidad)
                    : (!cantidad && (!l.unidad || l.unidad==='INDETERMINADA')), 'Revisa cantidad y unidad de duración.');
                const conjunto = vistos.get(l.episodioId) || [];
                conjunto.push(l);
                vistos.set(l.episodioId, conjunto);
            }
        }
        for (const par of vistos.values()) {
            if (par.length === 1) continue;
            // Solo la entrada y su acción pueden compartir episodio en un mismo acto.
            exigir(par.length===2 && par[0].familia===par[1].familia &&
                par.some(l=>l.decision==='Entrada') &&
                par.some(l=>['Ajustar','Discontinuar'].includes(l.decision)), 'Episodio repetido fuera de la excepción de entrada.');
        }
    }
    function aFila(a) {
        const r = contrato(a.hoja);
        validar(a);
        const fila = {...a.extras};
        for (const k of Object.keys(fila)) {
            exigir(!/^(?:Med_|Previo_|Medicacion_Lineas$)/.test(k) && !Object.values(acto).includes(k),
                'El bloque de datos adicionales contiene campos reservados.');
        }
        for (const [k,c] of Object.entries(acto)) fila[c] = texto(a[k]);
        fila.Tipo_Visita ??= a.anteriorId ? 'Seguimiento' : 'Primera Visita';
        fila.Diagnostico_Primario ??= a.hoja.toLowerCase();
        fila.Medicacion_Lineas = String(a.lineas?.length ?? 0);
        for (const [k,prefijo,,campos] of grupos(a.hoja)) {
            (a[k] ?? []).forEach((l,i) => {
                for (const [clave,sufijo] of Object.entries(campos)) {
                    fila[prefijo+'_'+(i+1)+'_'+sufijo] = texto(l[clave]);
                }
            });
        }
        r.exportar(a.hoja,fila); // Aplica las mismas garantías de transporte que el TSV de T1.
        return fila;
    }
    function deFila(hoja,fila) {
        const r = contrato(hoja);
        r.exportar(hoja,fila);
        const extras = {...fila};
        function extraer(c) {
            const v = texto(extras[c]);
            delete extras[c];
            return v;
        }
        const a = {hoja,extras};
        for (const [k,c] of Object.entries(acto)) a[k] = extraer(c);
        const cuenta = extraer('Medicacion_Lineas');
        for (const [k,prefijo,max,campos] of grupos(hoja)) {
            a[k] = [];
            for (let i=1;i<=max;i++) {
                const l = {};
                for (const [clave,sufijo] of Object.entries(campos)) {
                    l[clave] = extraer(prefijo+'_'+i+'_'+sufijo);
                }
                if (Object.values(l).some(Boolean)) a[k].push(l);
            }
        }
        exigir(cuenta===String(a.lineas.length) || (!cuenta && !a.lineas.length), 'El contador de medicación no coincide con las posiciones ocupadas.');
        validar(a);
        return a;
    }
    root.R17Adaptador = Object.freeze({aFila,deFila});
})(globalThis);
