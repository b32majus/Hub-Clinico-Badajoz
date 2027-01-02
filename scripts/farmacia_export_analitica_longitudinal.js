/* E08: read-only projection of the selected cohort, not an operational writer. */
(function (root) {
    'use strict';
    const A = 'actos_lineas.csv', E = 'ea_observaciones.csv', S = 'ea_sospechas.csv',
        C = 'ea_causalidad.csv', P = 'proms.csv', R = 'respuestas.csv', D = 'detalle.csv', Q = 'cobertura.csv';
    const own = (o,k) => Object.prototype.hasOwnProperty.call(o || {}, k);
    const present = v => v !== null && v !== undefined && v !== '';
    const array = v => Array.isArray(v) ? v : [];
    const scalar = v => ['string','number','boolean'].includes(typeof v) && (typeof v !== 'number' || Number.isFinite(v));
    const key = (...v) => JSON.stringify(v);
    function canonical(v) {
        if (Array.isArray(v)) return v.map(canonical);
        if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map(k => [k,canonical(v[k])]));
        return v;
    }
    const signature = v => JSON.stringify(canonical(v));
    const headers = {
        [A]: 'paciente_ref acto_ref linea_ref tratamiento_ref evento_ref fecha_acto cobertura_linea origen_valoracion_ea adherencia_ref',
        [E]: 'paciente_ref acto_ref ea_registro_ref tipo_registro episodio_ref observacion_ref episodio_relacionado_ref observacion_base_ref acto_base_ref descripcion_ea evolucion gravedad estado_registro revision_confirmada revision_sin_cambios legacy_estado legacy_resolucion legacy_accion fecha_registro',
        [S]: 'paciente_ref acto_ref sospecha_ref ea_registro_ref episodio_ref observacion_ref medicacion_ref linea_ref',
        [C]: 'paciente_ref acto_ref evaluacion_ref ea_registro_ref episodio_ref observacion_ref medicacion_ref metodo estado categoria puntuacion valoracion_final resultado_registrado_legacy',
        [P]: 'paciente_ref acto_ref prom_ref instrumento version valor completo respuestas_contestadas fecha_registro',
        [R]: 'paciente_ref acto_ref tipo_registro registro_ref instrumento_metodo item_ref respuesta puntuacion',
        [D]: 'paciente_ref acto_ref linea_ref coleccion registro_ref campo tipo_valor valor codigo_origen fecha_registro',
        [Q]: 'paciente_ref acto_ref categoria estado motivo recuento'
    };
    const privacy = new Set('identifier_value identifier_system patient_name professional_ref professional_display'.split(' '));
    const narrative = new Set('request_source_observations requested_justification validation_pending_reason validation_denial_reason pharmacy_observations other_validation_observations vaccination_observations pharmacy_visit_notes stratification_change_reason visit_general_observations dispensation_observations movement_reason suspension_reason line_observations'.split(' '));
    const transport = new Set('bridge_status bridge_processed_at bridge_error_code bridge_error_detail row_id row_role row_index row_count recorded_at occurred_at demo_flag event_schema_version row_schema_version hospital_code'.split(' '));
    const ids = {event_id:'evento_ref',source_event_id:'evento_ref',patient_id:'paciente_ref',request_id:'solicitud_ref',validation_id:'validacion_ref',first_visit_id:'primera_visita_ref',visit_id:'visita_ref',treatment_id:'tratamiento_ref',line_id:'linea_ref',validated_treatment_id:'tratamiento_validado_ref',validated_line_id:'linea_validada_ref',adverse_event_id:'episodio_ref'};
    const jsonDest = {validation_blockers_json:D,clinical_observations_json:D,related_treatments_json:D,proms_json:P+' + '+R,adherence_answers_json:R,adverse_event_suspects_json:S,causality_assessments_json:C+' + '+R};
    const legacy = {adverse_event_status:'legacy_estado',adverse_event_description:'descripcion_ea',adverse_event_severity:'gravedad',adverse_event_resolution_status:'legacy_resolucion',adverse_event_action:'legacy_accion'};
    const lineFields = new Set(('treatment_id line_id line_role is_primary_line line_status_at_event active_at_event line_drug_name line_active_ingredient line_presentation line_dose_text line_route line_schedule_code line_schedule_label line_schedule_other_text line_selected_drug_id line_catalog_source line_national_code line_registration_number dispensation_status dispensation_observations specific_review_status specific_review_reason therapeutic_movement_type new_dose_text new_schedule_code new_schedule_label new_schedule_other_text new_route movement_reason movement_effective_date suspension_status suspension_reason suspension_effective_date line_observations adherence_collection_status adherence_instrument adherence_result adherence_answers_json').split(' '));
    const extra = {fh_act_id:A+': acto_ref',fh_patient_ref:A+': paciente_ref',ea_present:A+': ea_present',ea_episode_id:E+': episodio_ref',ea_observation_id:E+': observacion_ref',ea_related_episode_id:E+': episodio_relacionado_ref',ea_basis_observation_id:E+': observacion_base_ref',ea_medication_ref:S+' / '+C+': medicacion_ref',ea_evaluation_id:C+': evaluacion_ref',ea_evaluation_method:C+': metodo',ea_record_status:E+': estado_registro',ea_evaluation_status:C+': estado',ea_payload_codec:'Validación interna',ea_payload_json:E+' / '+S+' / '+C+' / '+R+' / '+D};
    const numeric = new Set(['valor','puntuacion','respuestas_contestadas','recuento']);
    const bool = new Set(['completo','revision_confirmada','revision_sin_cambios','is_primary_line','active_at_event']);
    const allowedTypes = new Set(['pharmacy_validation','pharmacy_first_visit','pharmacy_followup','pharmacy_worklist_action']);
    const date = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}(?:$|T)/.test(v) ? v.slice(0,10) : '';
    function schema() {
        const defs = root.FarmaciaExportV2Core?.FIELD_DEFINITIONS;
        if (!Array.isArray(defs) || defs.length !== 154) throw Error('CONTRATO_FH_NO_DISPONIBLE');
        const cols = Object.fromEntries(Object.entries(headers).map(([t,v])=>[t,v.split(' ')]));
        const source = [], direct = [], refFields = [], types = {};
        for (const f of defs) {
            let destino, regla;
            const n = f.name;
            if (privacy.has(n)) {destino='No exportar';regla='Identidad directa/profesional excluida';}
            else if (narrative.has(n)) {destino=Q;regla='Texto narrativo excluido por minimización';}
            else if (transport.has(n)) {destino='Validación interna / cobertura';regla='No volcar transporte ni errores libres';}
            else if (own(ids,n)) {
                destino=(n==='adverse_event_id'?E:A)+': '+ids[n]; regla='Referencia opaca, solo vínculo acreditado; legado no crea episodio';
                if (n!=='adverse_event_id' && !cols[A].includes(ids[n])) cols[A].push(ids[n]);
                if (!['event_id','source_event_id','patient_id','line_id','treatment_id','adverse_event_id'].includes(n)) refFields.push(n);
            } else if (own(jsonDest,n)) {destino=jsonDest[n];regla='Colección explícita admitida, sin volcar JSON bruto';}
            else if (n==='adverse_event_description'||n==='adverse_event_action') {destino=Q;regla='Texto narrativo excluido en el libro de evaluación';} else if (own(legacy,n)) {destino=E+': '+legacy[n];regla='Declaración histórica sin crear episodio';}
            else {destino=A+': '+n;regla='Valor registrado, respetar ámbito';cols[A].push(n);direct.push(n);types[n]=f.type;}
            source.push({campo_origen:n,bloque:f.block,tipo:f.type,destino_propuesto:destino,regla});
        }
        cols[A].push('ea_present');
        Object.entries(extra).forEach(([n,destino])=>source.push({campo_origen:n,bloque:'EA tipado',tipo:'según codec',destino_propuesto:destino,regla:'Índice validado; asociaciones explícitas, sin payload crudo'}));
        const dictionary=[];
        for (const [t,fields] of Object.entries(cols)) for (const f of fields) dictionary.push({tabla:t,campo:f,tipo:t===D&&f==='valor'?'según tipo_valor':bool.has(f)||types[f]==='boolean'?'booleano':numeric.has(f)||types[f]==='integer'?'numero':'texto',ambito:t===A?(lineFields.has(f)||['linea_ref','tratamiento_ref','adherencia_ref'].includes(f)?'línea':'acto'):t,fuente:direct.includes(f)?f:'proyección E08.2 / '+f,regla_vacio:'Vacío = no disponible/no consta; cero válido si registrado'});
        return {cols,direct,refFields,dictionary,source,types};
    }

    function build(input) {
        const {mode,records,dataPort,readModel,dataset}=input||{};
        if (!['raw','demo'].includes(mode)||!Array.isArray(records)||!records.length) throw Error('COHORTE_VACIA_O_FUENTE_NO_DISPONIBLE');
        const sch=schema(), tables=Object.fromEntries(Object.keys(sch.cols).map(t=>[t,[]]));
        const counters=new Map(), refs=new Map(), patientIds=new Set(), actRefs=new Set(), episodeRefs=new Set();
        function ref(kind, scope, value) {
            if (!present(value)) return '';
            const k=key(kind,scope,value);
            if (!refs.has(k)) {const n=(counters.get(kind)||0)+1;counters.set(kind,n);refs.set(k,kind+'-'+String(n).padStart(6,'0'));}
            return refs.get(k);
        }
        function put(t,row) {
            const out={};
            for (const f of sch.cols[t]) if (scalar(row[f])) out[f]=row[f];
            tables[t].push(out);
        }
        function warn(ctx,categoria,estado,motivo,recuento=1) {put(Q,{...ctx,categoria,estado,motivo,recuento});}
        function commonValue(rows,f,ctx) {
            const vals=rows.filter(r=>present(r[f])).map(r=>r[f]), uniq=new Map(vals.map(v=>[signature(v),v]));
            if (uniq.size>1) {warn(ctx,'campo_comun','conflicto','Valores distintos del campo '+f+' en un mismo acto');return undefined;}
            return uniq.values().next().value;
        }
        function answers(ctx,kind,id,instrument,items) {
            if (items == null) return;
            if (Array.isArray(items)) {
                for (const a of items) {
                    if (!a || !present(a.item)) {warn(ctx,'respuestas','no_disponible','Ítem sin identidad explícita');continue;}
                    put(R,{...ctx,tipo_registro:kind,registro_ref:id,instrumento_metodo:instrument,item_ref:a.item,respuesta:a.response,puntuacion:a.score});
                }
            } else if (typeof items==='object') {
                for (const [q,v] of Object.entries(items)) {
                    // Question keys are technical identifiers; do not dump arbitrary payload.
                    if (!/^[a-zA-Z0-9_]{1,48}$/.test(q)||!scalar(v)) {warn(ctx,'respuestas','no_disponible','Respuesta no representable');continue;}
                    put(R,{...ctx,tipo_registro:kind,registro_ref:id,instrumento_metodo:instrument,item_ref:q,respuesta:v});
                }
            } else warn(ctx,'respuestas','no_disponible','Colección no estructurada');
        }
        function prom(ctx,item,idx) {
            const instrument=item?.instrument||item?.tipo_prom||item?.type;
            if (!present(instrument)) {warn(ctx,'PROM','no_disponible','Instrumento no acreditado');return;}
            const id=ref('PR',ctx.paciente_ref,key(ctx.acto_ref,idx,instrument,item.instrumentVersion||''));
            put(P,{...ctx,prom_ref:id,instrumento:instrument,version:item.instrumentVersion,valor:own(item,'value')?item.value:item.valor,completo:item.complete,respuestas_contestadas:item.answeredCount,fecha_registro:item.date||item.fecha});
            answers(ctx,'prom',id,instrument,item.answers);
        }
        function detail(ctx,collection,id,field,value,code,datetime) {
            if (!scalar(value)) return;
            put(D,{...ctx,coleccion:collection,registro_ref:id,campo:field,tipo_valor:typeof value,valor:value,codigo_origen:code,fecha_registro:datetime});
        }
        function other(ctx,f,items) {
            if (!present(items)) return;
            if (!Array.isArray(items)) {warn(ctx,f,'no_disponible','Colección no representable sin interpretación');return;}
            items.forEach((v,i)=>{
                const id=ref('DET',ctx.paciente_ref,key(ctx.acto_ref,f,i));
                if (f==='validation_blockers_json' && scalar(v)) {if(typeof v==='string' && /^[a-z][a-z0-9_]{0,80}$/.test(v)) detail(ctx,f,id,'valor',v); else warn(ctx,f,'excluido_por_minimizacion','Bloqueo sin código estructurado');return;}
                if (!v||typeof v!=='object') {warn(ctx,f,'no_disponible','Registro no estructurado');return;}
                if (f==='clinical_observations_json') {
                    // Input text / original request envelopes are not an analytical field.
                    const code=v.code;
                    if (typeof code==='string' && /^(hs_ihs4|hs_hurley|hs_dlqi|psoriasis_pasi|psoriasis_bsa|psoriasis_dlqi|psoriasis_pga|atopic_dermatitis_easi|atopic_dermatitis_scorad|atopic_dermatitis_dlqi_poem|(?:hs|psoriasis|atopic_dermatitis)_previous_[a-z_]+)$/.test(code)
                        && scalar(v.value) && (typeof v.value!=='string'||/^(?:yes|no|si|sí|pendiente|[0-9.,]+|I|II|III)$/i.test(v.value))) detail(ctx,f,id,'valor',v.value,code);
                    else warn(ctx,f,'excluido_por_minimizacion','Observación no codificada o texto original');
                } else {
                    const allow=f==='related_treatments_json'?['farmaco','principioActivo','presentacion','dosis','via','pauta','nombre','principio_activo','route','schedule','drug_name','active_ingredient','relation','dose_text','schedule_label']:['code','status','type'];
                    let n=0;
                    for (const k of allow) if (scalar(v[k]) && present(v[k])) {detail(ctx,f,id,k,v[k]);n++;}
                    if (!n) warn(ctx,f,'no_disponible','Registro sin atributos admitidos');
                    if (Object.keys(v).some(k=>!allow.includes(k)&&present(v[k]))) warn(ctx,f,'excluido_por_minimizacion','Atributos adicionales no proyectados');
                }
            });
        }
        function legacyEa(ctx,rows,synthetic=false) {
            const seen=new Set();
            rows.forEach((r,i)=>{
                const data=Object.fromEntries(Object.keys(legacy).filter(f=>present(r[f])).map(f=>[f,r[f]]));
                const suspects=r.adverse_event_suspects_json, evaluations=r.causality_assessments_json;
                if (!Object.keys(data).length&&!present(suspects)&&!present(evaluations)) return;
                const sig=signature([data,suspects,evaluations]);if(seen.has(sig)) return;seen.add(sig);
                const id=ref('ER',ctx.paciente_ref,key(ctx.acto_ref,'legacy',i,r._demoId||''));
                const entry={...ctx,ea_registro_ref:id,tipo_registro:'declaracion_legacy',fecha_registro:r._date};
                for (const [f,k] of Object.entries(legacy)) if (synthetic||!['adverse_event_description','adverse_event_action'].includes(f)) entry[k]=r[f];
                put(E,entry);
                warn(ctx,'EA','sin_identidad_episodio','Declaración histórica sin identidad de episodio acreditada');
                if (!synthetic&&present(r.adverse_event_description)) warn(ctx,'EA','excluido_por_minimizacion','Descripción clínica literal pendiente de autorización institucional');
                // Legacy records may contain explicit associations but never create an episode or assign by drug name.
                array(suspects).forEach((sus,j)=>{
                    const medication=typeof sus==='string'?sus:sus?.medicationRef||sus?.suspectRef||sus?.line_id;
                    if (!present(medication)) {warn(ctx,'EA','no_disponible','Sospecha histórica sin referencia explícita');return;}
                    put(S,{...ctx,sospecha_ref:ref('S',ctx.paciente_ref,key(id,j)),ea_registro_ref:id,medicacion_ref:ref('M',ctx.paciente_ref,medication)});
                });
                array(evaluations).forEach((ev,j)=>{
                    if (!ev||typeof ev!=='object'||!present(ev.method)) {warn(ctx,'causalidad','no_disponible','Valoración histórica sin método acreditado');return;}
                    const eid=ref('C',ctx.paciente_ref,key(id,j));
                    put(C,{...ctx,evaluacion_ref:eid,ea_registro_ref:id,medicacion_ref:ref('M',ctx.paciente_ref,ev.medicationRef||ev.suspectRef||ev.suspect_id),metodo:ev.method,estado:ev.status,categoria:ev.category,puntuacion:ev.score,valoracion_final:ev.final_assessment,resultado_registrado_legacy:ev.result});
                    answers(ctx,'causalidad',eid,ev.method,ev.answers);
                });
                if ((present(suspects)&&!Array.isArray(suspects))||(present(evaluations)&&!Array.isArray(evaluations))) warn(ctx,'EA','no_disponible','Colección histórica no estructurada');
            });
        }
        function typedEa(ctx,decoded,obsLookup,knownLines,synthetic) {
            for (const o of array(decoded.adverse_events)) {
                const episode=ref('E',ctx.paciente_ref,o.episode_id), obs=ref('O',ctx.paciente_ref,o.observation_id);
                if (!episode||!obs) throw Error('IDENTIDAD_EA_NO_ACREDITADA');
                episodeRefs.add(episode);
                const id=ref('ER',ctx.paciente_ref,o.observation_id), basis=o.basis;
                const baseObs=basis?.observation_id?obsLookup.get(basis.observation_id):null;
                if (basis?.observation_id&&!baseObs) warn(ctx,'EA','referencia_historica_no_disponible','Observación base fuera de fuente aceptada');
                put(E,{...ctx,ea_registro_ref:id,tipo_registro:'observacion',episodio_ref:episode,observacion_ref:obs,episodio_relacionado_ref:ref('E',ctx.paciente_ref,o.relatedEpisodeId),observacion_base_ref:baseObs?ref('O',ctx.paciente_ref,basis.observation_id):'',acto_base_ref:baseObs||'',descripcion_ea:synthetic?o.description:undefined,evolucion:o.evolution,gravedad:o.severity,estado_registro:o.status,revision_confirmada:o.review?.confirmed,revision_sin_cambios:o.review?.unchanged});
                if (!synthetic&&present(o.description)) warn(ctx,'EA','excluido_por_minimizacion','Descripción clínica literal pendiente de autorización institucional');
                array(o.suspicions).forEach((s,j)=>put(S,{...ctx,sospecha_ref:ref('S',ctx.paciente_ref,key(o.observation_id,j)),ea_registro_ref:id,episodio_ref:episode,observacion_ref:obs,medicacion_ref:ref('M',ctx.paciente_ref,s.medicationRef),linea_ref:knownLines.has(s.medicationRef)?ref('L',ctx.paciente_ref,s.medicationRef):''}));
                array(o.evaluations).forEach(ev=>{
                    if (!present(ev.evaluation_id)||!present(ev.method)) throw Error('EVALUACION_EA_NO_ACREDITADA');
                    if (ev.status!=='completado') warn(ctx,'causalidad','estado_no_acreditado','Evaluación histórica sin estado de completitud declarado');
                    const eid=ref('C',ctx.paciente_ref,key(o.observation_id,ev.evaluation_id));
                    put(C,{...ctx,evaluacion_ref:eid,ea_registro_ref:id,episodio_ref:episode,observacion_ref:obs,medicacion_ref:ref('M',ctx.paciente_ref,ev.medicationRef),metodo:ev.method,estado:ev.status,categoria:ev.category,puntuacion:ev.score,valoracion_final:ev.final_assessment,resultado_registrado_legacy:ev.result});
                    answers(ctx,'causalidad',eid,ev.method,ev.answers);
                });
            }
        }
        function mainRows(ctx,event,rows,decoded) {
            const selected=[];
            for (const r of rows) {
                let lid='';
                if (['first_visit_line','followup_line'].includes(r.row_role)&&present(r.line_id)) lid=r.line_id;
                if (r.row_role==='validation'&&r.validation_result==='validated'&&present(r.validated_line_id)) lid=r.validated_line_id;
                if (lid) selected.push({r,lid});
            }
            if (new Set(selected.map(x=>x.lid)).size!==selected.length) throw Error('LINEAS_REPETIDAS_EN_ACTO');
            if (!selected.length) warn(ctx,'linea','participacion_no_acreditada','Acto sin línea explícitamente acreditada');
            const common={};
            for (const f of sch.direct) if (!lineFields.has(f)) common[f]=commonValue(rows,f,ctx);
            for (const f of sch.refFields) common[ids[f]]=ref(ids[f],ctx.paciente_ref,commonValue(rows,f,ctx));
            let fecha;
            if (event.event_type==='pharmacy_followup') fecha=common.visit_date;
            else if (event.event_type==='pharmacy_first_visit') fecha=common.first_visit_date;
            else fecha=commonValue(rows,'occurred_at',ctx);
            const base={...common,...ctx,evento_ref:ref('V',ctx.paciente_ref,event.source_event_id),fecha_acto:date(fecha),event_type:event.event_type,ea_present:decoded?.present,origen_valoracion_ea:decoded?'tipado':''};
            if (!date(fecha)) warn(ctx,'fecha','no_disponible','Fecha del acto no acreditada');
            for (const x of selected.length?selected:[{r:null,lid:''}]) {
                const line=x.r,lid=ref('L',ctx.paciente_ref,x.lid);
                const out={...base,linea_ref:lid,tratamiento_ref:ref('T',ctx.paciente_ref,line?.treatment_id||line?.validated_treatment_id),cobertura_linea:line?'acreditada':'no_acreditada'};
                if (line) {
                    for (const f of sch.direct) if (lineFields.has(f)) out[f]=line[f];
                    if (present(line.adherence_instrument)||present(line.adherence_answers_json)||present(line.adherence_result)) {
                        out.adherencia_ref=ref('AD',ctx.paciente_ref,key(ctx.acto_ref,lid,line.adherence_instrument||''));
                        answers(ctx,'adherencia',out.adherencia_ref,line.adherence_instrument,line.adherence_answers_json);
                    }
                }
                put(A,out);
            }
            const promRecords=new Map();
            for (const r of rows) {
                if (present(r.proms_json)&&!Array.isArray(r.proms_json)) warn(ctx,'PROM','no_disponible','PROM histórico sin colección de instrumentos reconocida');
                for (const p of array(r.proms_json)) {
                if (!p||typeof p!=='object') continue;
                const k=key(p.instrument||p.tipo_prom||p.type,p.instrumentVersion||'');
                if (!promRecords.has(k)) promRecords.set(k,new Map());
                promRecords.get(k).set(signature(p),p);
                }
            }
            for (const [k,v] of promRecords) {
                if (v.size!==1) {warn(ctx,'PROM','conflicto','Instrumento repetido con contenido contradictorio en el mismo acto');continue;}
                prom(ctx,v.values().next().value,k);
            }
            for (const f of ['validation_blockers_json','clinical_observations_json','related_treatments_json']) other(ctx,f,commonValue(rows,f,ctx));
            if (rows.some(r=>[...narrative].some(f=>present(r[f])))) warn(ctx,'privacidad','excluido_por_minimizacion','Texto narrativo general no exportado');
        }
        const typedGroups=new Map();
        if (mode==='raw') {
            if (!dataPort||typeof dataPort.getPatientEvents!=='function'||!readModel||!Array.isArray(readModel.events)) throw Error('FUENTE_RAW_NO_DISPONIBLE');
            for (const r of array(readModel.typed_rows)) {
                const k=key(r.patient_id,r.source_event_id);
                if (!typedGroups.has(k)) typedGroups.set(k,[]);
                typedGroups.get(k).push(r);
            }
        }
        records.forEach((p,index)=>{
            if (!present(p?.patient_id)||patientIds.has(p.patient_id)) throw Error('IDENTIDAD_PACIENTE_NO_UNICA');
            patientIds.add(p.patient_id);
            const patient=ref('P','cohorte',p.patient_id), base={paciente_ref:patient};
            if (mode==='raw') {
                const events=dataPort.getPatientEvents(p.patient_id);
                if (!Array.isArray(events)) throw Error('HISTORIA_NO_DISPONIBLE');
                const decodedBySource=new Map(), actMap=new Map(), obsLookup=new Map(), typedActIds=new Set(), knownLines=new Set();
                for (const ev of events) {
                    if (!allowedTypes.has(ev.event_type)) {warn(base,'acto','no_disponible','Tipo de acto no admitido');continue;}
                    if (!present(ev.source_event_id)||ev.patient_id!==p.patient_id||actMap.has(ev.source_event_id)) throw Error('IDENTIDAD_ACTO_NO_UNICA');
                    for (const item of array(ev.rows)) {const r=item.canonical_row;if (['first_visit_line','followup_line'].includes(r?.row_role)&&present(r.line_id)) knownLines.add(r.line_id);if(r?.row_role==='validation'&&r.validation_result==='validated'&&present(r.validated_line_id)) knownLines.add(r.validated_line_id);}
                    const group=typedGroups.get(key(p.patient_id,ev.source_event_id));
                    let decoded=null;
                    if (group) {
                        if (!root.FarmaciaBridgeRawEaV21Core) throw Error('LECTOR_EA_NO_DISPONIBLE');
                        decoded=root.FarmaciaBridgeRawEaV21Core.decodeFollowupRows(group.slice().sort((a,b)=>a.row_index-b.row_index));
                        if (!present(decoded.actId)||typedActIds.has(decoded.actId)||decoded.patientRef!==readModel.patient_refs?.[p.patient_id]) throw Error('IDENTIDAD_ACTO_TIPADO_NO_UNICA');
                        typedActIds.add(decoded.actId);decodedBySource.set(ev.source_event_id,decoded);
                    }
                    const aid=ref('A',patient,decoded?key('typed',decoded.actId):key('legacy',ev.source_event_id));
                    actMap.set(ev.source_event_id,aid);actRefs.add(aid);
                    for (const o of array(decoded?.adverse_events)) {
                        if (!present(o.observation_id)||obsLookup.has(o.observation_id)) throw Error('IDENTIDAD_OBSERVACION_NO_UNICA');
                        obsLookup.set(o.observation_id,aid);
                    }
                }
                if (decodedBySource.size) {
                    const validated=dataPort.getAdverseEventEpisodes?.(p.patient_id);
                    if (!validated?.ok||validated.actCount!==decodedBySource.size) throw Error('HISTORIA_EA_NO_VALIDADA');
                }
                for (const ev of events) {
                    if (!actMap.has(ev.source_event_id)) continue;
                    const ctx={...base,acto_ref:actMap.get(ev.source_event_id)}, rows=array(ev.rows).map(r=>r.canonical_row);
                    if (!rows.length||rows.some(r=>!r||r.patient_id!==p.patient_id)) throw Error('FILAS_ACTO_NO_VALIDAS');
                    const decoded=decodedBySource.get(ev.source_event_id);
                    mainRows(ctx,ev,rows,decoded);
                    if (decoded) typedEa(ctx,decoded,obsLookup,knownLines,false);else legacyEa(ctx,rows);
                }
                if (p.warning_count) warn(base,'lector','advertencias','Advertencias del lector de origen (consultar fuente)',p.warning_count);
                if (p.excluded_event_count) warn(base,'lector','excluido','Actos excluidos por lector',p.excluded_event_count);
                if (p.source_error_count) warn(base,'lector','excluido','Errores de origen no exportados',p.source_error_count);
            } else {
                if (!dataset?.synthetic_data||!Array.isArray(dataset.pacientes)) throw Error('DEMO_NO_DISPONIBLE');
                const matches=dataset.pacientes.filter((x,i)=>(x.cip||'demo-patient-'+i)===p.patient_id);
                if (matches.length!==1) throw Error('IDENTIDAD_DEMO_NO_UNICA');
                const d=matches[0];
                const kinds={'Validacion Farmacia':'pharmacy_validation','Primera visita Farmacia':'pharmacy_first_visit','Seguimiento Farmacia':'pharmacy_followup'};
                array(d.episodios_asistenciales).forEach((ev,i)=>{
                    if (!own(kinds,ev.tipo)) return;
                    const aid=ref('A',patient,key('demo-act',i)),ctx={...base,acto_ref:aid};actRefs.add(aid);
                    put(A,{...ctx,fecha_acto:date(ev.fecha),event_type:kinds[ev.tipo],service_label:ev.servicio,event_status:ev.estado,cobertura_linea:'no_acreditada'});
                    warn(ctx,'linea','participacion_no_acreditada','Demo: no existe asociación explícita a línea del acto');
                });
                array(d.proms).forEach((p,i)=>prom({...base,acto_ref:''},p,i));
                array(d.eventos_adversos).forEach((e,i)=>legacyEa({...base,acto_ref:''},[{_demoId:i,_date:e.fecha,adverse_event_status:'present',adverse_event_description:e.descripcion_corta,adverse_event_severity:e.gravedad,adverse_event_resolution_status:e.resuelto,adverse_event_action:e.accion_tomada,adverse_event_suspects_json:e.sospechosos,causality_assessments_json:e.causalidad?[e.causalidad]:null}],true));
                // Demo patient-level records remain explicitly unattached, not invented acts.
                for (const [collection,items,fields] of [
                    ['tratamientos',d.tratamientos,['nombre_comercial','principio_activo','presentacion_dosis','via','pauta','fecha_inicio','fecha_fin','activo','estado_validacion_farmacia']],
                    ['cambios_pauta',d.cambios_pauta,['tipo','fecha','estado_validacion_farmacia']],
                    ['actividad_clinica',d.actividad_clinica,['tipo_indice','valor','fecha']],
                    ['adherencia',d.adherencia,['escala','resultado','fecha']],
                    ['comorbilidades',d.comorbilidades_relevantes,['nombre','tipo']]
                ]) array(items).forEach((item,i)=>{const id=ref('DET',patient,key(collection,i));fields.forEach(f=>detail(base,collection,id,f,item[f],undefined,item.fecha));});
                for (const f of ['sexo','edad']) detail(base,'contexto_paciente',ref('DET',patient,'contexto'),f,d[f]);
                warn(base,'demo','vinculo_acto_no_acreditado','PROMs, EA y otros registros demo tienen identidad propia pero no referencia explícita al acto');
            }
        });
        warn({},'privacidad','excluido_por_defecto','Identificadores directos, profesionales, narrativas y payloads originales no exportados');
        const counts={patients:patientIds.size,acts:actRefs.size,rows:tables[A].length,episodes:episodeRefs.size,observations:tables[E].filter(r=>r.tipo_registro==='observacion').length,legacy:tables[E].filter(r=>r.tipo_registro==='declaracion_legacy').length,evaluations:tables[C].length,proms:tables[P].length,partial:tables[P].filter(r=>r.completo===false).length,warnings:tables[Q].length};
        if (!counts.acts) throw Error('SIN_ACTOS_FARMACEUTICOS_DISPONIBLES');
        return {mode,counts,tables,columns:sch.cols,dictionary:sch.dictionary,sourceMap:sch.source};
    }

    function csvCell(value) {
        let s=scalar(value)?String(value):'';
        if (typeof value==='string'&&/^[\s\u0000-\u001f]*[=+\-@]/.test(s)) s="'"+s;
        return '"'+s.replace(/"/g,'""')+'"';
    }
    function csv(columns,rows) {
        return '\ufeff'+[columns.map(csvCell).join(','),...rows.map(r=>columns.map(c=>csvCell(r[c])).join(','))].join('\r\n')+'\r\n';
    }
    // Standard ZIP store (method 0), bounded, local-only. No network or new dependency.
    const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++) c=(c>>>1)^((c&1)?0xedb88320:0);return c>>>0;});
    function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=(c>>>8)^crcTable[(c^b)&255];return (c^0xffffffff)>>>0;}
    function zip(files) {
        const enc=new TextEncoder(), chunks=[], directory=[];let offset=0,centralSize=0;
        const u16=(v,o,x)=>v.setUint16(o,x,true),u32=(v,o,x)=>v.setUint32(o,x,true);
        const limit=128*1024*1024;
        for (const [name,text] of Object.entries(files)) {
            const n=enc.encode(name),data=enc.encode(text),crc=crc32(data);
            if (offset+data.length>limit) throw Error('PAQUETE_SUPERA_LIMITE_LOCAL');
            const h=new Uint8Array(30+n.length),v=new DataView(h.buffer);
            u32(v,0,0x04034b50);u16(v,4,20);u16(v,6,0x800);u16(v,12,33);u32(v,14,crc);u32(v,18,data.length);u32(v,22,data.length);u16(v,26,n.length);h.set(n,30);
            const c=new Uint8Array(46+n.length),d=new DataView(c.buffer);
            u32(d,0,0x02014b50);u16(d,4,20);u16(d,6,20);u16(d,8,0x800);u16(d,14,33);u32(d,16,crc);u32(d,20,data.length);u32(d,24,data.length);u16(d,28,n.length);u32(d,42,offset);c.set(n,46);
            chunks.push(h,data);directory.push(c);offset+=h.length+data.length;centralSize+=c.length;
        }
        const e=new Uint8Array(22),v=new DataView(e.buffer);u32(v,0,0x06054b50);u16(v,8,directory.length);u16(v,10,directory.length);u32(v,12,centralSize);u32(v,16,offset);
        const result=new Uint8Array(offset+centralSize+22);let cursor=0;for(const c of [...chunks,...directory,e]){result.set(c,cursor);cursor+=c.length;}return result;
    }
    function archive(model) {
        const files={};
        for (const [t,rows] of Object.entries(model.tables)) files[t]=csv(model.columns[t],rows);
        files['diccionario.csv']=csv(['tabla','campo','tipo','ambito','fuente','regla_vacio'],model.dictionary);
        files['mapa_origen.csv']=csv(['campo_origen','bloque','tipo','destino_propuesto','regla'],model.sourceMap);
        files['LEEME.txt']=['FarmaNEXus · E08 longitudinal v1 · Evaluación, no uso clínico real',
            'Fuente: '+(model.mode==='raw'?'libro de evaluación cargado':'demo sintética'), 'Pacientes seleccionados por los filtros; todos los actos FH disponibles, no solo el periodo.',
            'Actos: '+model.counts.acts+'; pacientes: '+model.counts.patients+'; filas principales: '+model.counts.rows,
            'Contar por referencias únicas. Las colecciones no se multiplican por líneas. Referencias solo dentro de este paquete; no anonimización.',
            'CSV UTF-8 BOM, coma, importar IDs/CN/CIE como texto; 0 válido, vacío no equivale a negativo. Revisar cobertura.csv. No cargar en Excel operativo.'].join('\r\n');
        return zip(files);
    }
    root.FarmaciaExportAnaliticaLongitudinal=Object.freeze({build,archive});
})(typeof window!=='undefined'?window:globalThis);
