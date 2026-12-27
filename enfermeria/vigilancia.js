const moduloEnf = 3;

const $=s=>document.getElementById(s), Q=globalThis.NexusCuestionarios, pros={"HAQ-DI": [["haqCategoria1", "haqAyuda1", "haqCategoria2", "haqAyuda2", "haqCategoria3", "haqAyuda3", "haqCategoria4", "haqAyuda4", "haqCategoria5", "haqAyuda5", "haqCategoria6", "haqAyuda6", "haqCategoria7", "haqAyuda7", "haqCategoria8", "haqAyuda8"], "<div class=\"hx\"><label class=\"haq-category-title\" for=\"haqCategoria1\">1. Vestirse y Arreglarse</label><select class=\"haq-score nx-campo__control\" data-category=\"1\" id=\"haqCategoria1\">\n                                            <option value=\"\">—</option>\n                                            <option value=\"0\">Sin dificultad (0)</option>\n                                            <option value=\"1\">Con alguna dificultad (1)</option>\n                                            <option value=\"2\">Con mucha dificultad (2)</option>\n                                            <option value=\"3\">Incapaz de hacer (3)</option>\n                                        </select><label class=\"row\">Ayuda<select class=\"nx-campo__control\" id=\"haqAyuda1\"><option value=\"\">—</option><option value=\"1\">Sí</option><option value=\"0\">No</option></select></label></div><div class=\"hx\"><label class=\"haq-category-title\" for=\"haqCategoria2\">2. Levantarse</label><select class=\"haq-score nx-campo__control\" data-category=\"2\" id=\"haqCategoria2\">\n                                            <option value=\"\">—</option>\n                                            <option value=\"0\">Sin dificultad (0)</option>\n                                            <option value=\"1\">Con alguna dificultad (1)</option>\n                                            <option value=\"2\">Con mucha dificultad (2)</option>\n                                            <option value=\"3\">Incapaz de hacer (3)</option>\n                                        </select><label class=\"row\">Ayuda<select class=\"nx-campo__control\" id=\"haqAyuda2\"><option value=\"\">—</option><option value=\"1\">Sí</option><option value=\"0\">No</option></select></label></div><div class=\"hx\"><label class=\"haq-category-title\" for=\"haqCategoria3\">3. Comer</label><select class=\"haq-score nx-campo__control\" data-category=\"3\" id=\"haqCategoria3\">\n                                            <option value=\"\">—</option>\n                                            <option value=\"0\">Sin dificultad (0)</option>\n                                            <option value=\"1\">Con alguna dificultad (1)</option>\n                                            <option value=\"2\">Con mucha dificultad (2)</option>\n                                            <option value=\"3\">Incapaz de hacer (3)</option>\n                                        </select><label class=\"row\">Ayuda<select class=\"nx-campo__control\" id=\"haqAyuda3\"><option value=\"\">—</option><option value=\"1\">Sí</option><option value=\"0\">No</option></select></label></div><div class=\"hx\"><label class=\"haq-category-title\" for=\"haqCategoria4\">4. Caminar</label><select class=\"haq-score nx-campo__control\" data-category=\"4\" id=\"haqCategoria4\">\n                                            <option value=\"\">—</option>\n                                            <option value=\"0\">Sin dificultad (0)</option>\n                                            <option value=\"1\">Con alguna dificultad (1)</option>\n                                            <option value=\"2\">Con mucha dificultad (2)</option>\n                                            <option value=\"3\">Incapaz de hacer (3)</option>\n                                        </select><label class=\"row\">Ayuda<select class=\"nx-campo__control\" id=\"haqAyuda4\"><option value=\"\">—</option><option value=\"1\">Sí</option><option value=\"0\">No</option></select></label></div><div class=\"hx\"><label class=\"haq-category-title\" for=\"haqCategoria5\">5. Higiene Personal</label><select class=\"haq-score nx-campo__control\" data-category=\"5\" id=\"haqCategoria5\">\n                                            <option value=\"\">—</option>\n                                            <option value=\"0\">Sin dificultad (0)</option>\n                                            <option value=\"1\">Con alguna dificultad (1)</option>\n                                            <option value=\"2\">Con mucha dificultad (2)</option>\n                                            <option value=\"3\">Incapaz de hacer (3)</option>\n                                        </select><label class=\"row\">Ayuda<select class=\"nx-campo__control\" id=\"haqAyuda5\"><option value=\"\">—</option><option value=\"1\">Sí</option><option value=\"0\">No</option></select></label></div><div class=\"hx\"><label class=\"haq-category-title\" for=\"haqCategoria6\">6. Alcanzar Objetos</label><select class=\"haq-score nx-campo__control\" data-category=\"6\" id=\"haqCategoria6\">\n                                            <option value=\"\">—</option>\n                                            <option value=\"0\">Sin dificultad (0)</option>\n                                            <option value=\"1\">Con alguna dificultad (1)</option>\n                                            <option value=\"2\">Con mucha dificultad (2)</option>\n                                            <option value=\"3\">Incapaz de hacer (3)</option>\n                                        </select><label class=\"row\">Ayuda<select class=\"nx-campo__control\" id=\"haqAyuda6\"><option value=\"\">—</option><option value=\"1\">Sí</option><option value=\"0\">No</option></select></label></div><div class=\"hx\"><label class=\"haq-category-title\" for=\"haqCategoria7\">7. Agarrar y Abrir Objetos</label><select class=\"haq-score nx-campo__control\" data-category=\"7\" id=\"haqCategoria7\">\n                                            <option value=\"\">—</option>\n                                            <option value=\"0\">Sin dificultad (0)</option>\n                                            <option value=\"1\">Con alguna dificultad (1)</option>\n                                            <option value=\"2\">Con mucha dificultad (2)</option>\n                                            <option value=\"3\">Incapaz de hacer (3)</option>\n                                        </select><label class=\"row\">Ayuda<select class=\"nx-campo__control\" id=\"haqAyuda7\"><option value=\"\">—</option><option value=\"1\">Sí</option><option value=\"0\">No</option></select></label></div><div class=\"hx\"><label class=\"haq-category-title\" for=\"haqCategoria8\">8. Actividades Cotidianas</label><select class=\"haq-score nx-campo__control\" data-category=\"8\" id=\"haqCategoria8\">\n                                            <option value=\"\">—</option>\n                                            <option value=\"0\">Sin dificultad (0)</option>\n                                            <option value=\"1\">Con alguna dificultad (1)</option>\n                                            <option value=\"2\">Con mucha dificultad (2)</option>\n                                            <option value=\"3\">Incapaz de hacer (3)</option>\n                                        </select><label class=\"row\">Ayuda<select class=\"nx-campo__control\" id=\"haqAyuda8\"><option value=\"\">—</option><option value=\"1\">Sí</option><option value=\"0\">No</option></select></label></div>"], "RAPID3": [["evaDolor", "evaGlobal"], "<div class=\"nx-campo\">\n                                    <label for=\"evaDolor\" class=\"nx-campo__etiqueta\">EVA Dolor (0-10)</label>\n                                    <input type=\"number\" id=\"evaDolor\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"evaGlobal\" class=\"nx-campo__etiqueta\">EVA Global del Paciente (0-10)</label>\n                                    <input type=\"number\" id=\"evaGlobal\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div>"], "BASDAI": [["basdaiP1", "basdaiP2", "basdaiP3", "basdaiP4", "basdaiP5", "basdaiP6"], "<div class=\"nx-campo\">\n                                    <label for=\"basdaiP1\" class=\"nx-campo__etiqueta\">P1: Fatiga (0-10)</label>\n                                    <input type=\"number\" id=\"basdaiP1\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basdaiP2\" class=\"nx-campo__etiqueta\">P2: Dolor Axial (0-10)</label>\n                                    <input type=\"number\" id=\"basdaiP2\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basdaiP3\" class=\"nx-campo__etiqueta\">P3: Dolor Articular Periférico (0-10)</label>\n                                    <input type=\"number\" id=\"basdaiP3\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basdaiP4\" class=\"nx-campo__etiqueta\">P4: Dolor Entesítico (0-10)</label>\n                                    <input type=\"number\" id=\"basdaiP4\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basdaiP5\" class=\"nx-campo__etiqueta\">P5: Rigidez Matutina - Nivel (0-10)</label>\n                                    <input type=\"number\" id=\"basdaiP5\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basdaiP6\" class=\"nx-campo__etiqueta\">P6: Rigidez Matutina - Duración (horas)</label>\n                                    <input type=\"number\" id=\"basdaiP6\" min=\"0\" step=\"0.1\" class=\"nx-campo__control\" max=\"24\">\n                                </div>"], "BASFI": [["basfiP1", "basfiP2", "basfiP3", "basfiP4", "basfiP5", "basfiP6", "basfiP7", "basfiP8", "basfiP9", "basfiP10"], "<div class=\"nx-campo\">\n                                    <label for=\"basfiP1\" class=\"nx-campo__etiqueta\">1. Ponerse los calcetines (o medias) sin la ayuda de otros medios externos.</label>\n                                    <input type=\"number\" id=\"basfiP1\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basfiP2\" class=\"nx-campo__etiqueta\">2. Recoger un bolígrafo del suelo sin ayuda inclinándose hacia adelante (doblando la cintura).</label>\n                                    <input type=\"number\" id=\"basfiP2\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basfiP3\" class=\"nx-campo__etiqueta\">3. Coger de una estantería un objeto situado por encima de su cabeza sin ayuda.</label>\n                                    <input type=\"number\" id=\"basfiP3\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basfiP4\" class=\"nx-campo__etiqueta\">4. Levantarse de una silla sin apoyar las manos ni utilizar ninguna otra ayuda.</label>\n                                    <input type=\"number\" id=\"basfiP4\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basfiP5\" class=\"nx-campo__etiqueta\">5. Estar acostado sobre la espalda y levantarse del suelo sin ayuda.</label>\n                                    <input type=\"number\" id=\"basfiP5\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basfiP6\" class=\"nx-campo__etiqueta\">6. Estar a pie firme sin apoyarse en nada durante 10 minutos y no tener molestias.</label>\n                                    <input type=\"number\" id=\"basfiP6\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basfiP7\" class=\"nx-campo__etiqueta\">7. Subir 12 ó 15 escalones sin agarrarse al pasamanos ni usar bastón o muletas (poniendo un pie en cada escalón).</label>\n                                    <input type=\"number\" id=\"basfiP7\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basfiP8\" class=\"nx-campo__etiqueta\">8. Mirarse un hombro girando sólo el cuello (sin girar el cuerpo).</label>\n                                    <input type=\"number\" id=\"basfiP8\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basfiP9\" class=\"nx-campo__etiqueta\">9. Realizar actividades que supongan un esfuerzo físico como ejercicios de rehabilitación, trabajos de jardinería o deportes.</label>\n                                    <input type=\"number\" id=\"basfiP9\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"basfiP10\" class=\"nx-campo__etiqueta\">10. Realizar actividades que requieran dedicación plena durante todo el día (en casa o en el trabajo).</label>\n                                    <input type=\"number\" id=\"basfiP10\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div>"], "ESSPRI": [["esspriSequedad", "esspriFatiga", "esspriDolor"], "<div class=\"nx-campo\">\n                            <label for=\"esspriSequedad\" class=\"nx-campo__etiqueta\"> ESSPRI — Sequedad (0-10):</label>\n                            <input type=\"number\" id=\"esspriSequedad\" step=\"0.1\" min=\"0\" max=\"10\" placeholder=\"Sequedad\" class=\"nx-campo__control\">\n                        </div><div class=\"nx-campo\">\n                            <label for=\"esspriFatiga\" class=\"nx-campo__etiqueta\"> ESSPRI — Fatiga (0-10):</label>\n                            <input type=\"number\" id=\"esspriFatiga\" step=\"0.1\" min=\"0\" max=\"10\" placeholder=\"Fatiga\" class=\"nx-campo__control\">\n                        </div><div class=\"nx-campo\">\n                            <label for=\"esspriDolor\" class=\"nx-campo__etiqueta\"> ESSPRI — Dolor (0-10):</label>\n                            <input type=\"number\" id=\"esspriDolor\" step=\"0.1\" min=\"0\" max=\"10\" placeholder=\"Dolor\" class=\"nx-campo__control\">\n                        </div>"], "EVA LES": [["evaDolorLes", "evaFatigaLes", "evaGlobalLes"], "<div class=\"nx-campo\">\n                            <label for=\"evaDolorLes\" class=\"nx-campo__etiqueta\"> EVA Dolor (0-10):</label>\n                            <input type=\"number\" id=\"evaDolorLes\" step=\"0.1\" min=\"0\" max=\"10\" placeholder=\"Dolor\" class=\"nx-campo__control\">\n                        </div><div class=\"nx-campo\">\n                            <label for=\"evaFatigaLes\" class=\"nx-campo__etiqueta\"> EVA Fatiga (0-10):</label>\n                            <input type=\"number\" id=\"evaFatigaLes\" step=\"0.1\" min=\"0\" max=\"10\" placeholder=\"Fatiga\" class=\"nx-campo__control\">\n                        </div><div class=\"nx-campo\">\n                            <label for=\"evaGlobalLes\" class=\"nx-campo__etiqueta\"> EVA Global (0-10):</label>\n                            <input type=\"number\" id=\"evaGlobalLes\" step=\"0.1\" min=\"0\" max=\"10\" placeholder=\"Valoración global\" class=\"nx-campo__control\">\n                        </div>"], "EVA": [["evaDolor", "evaGlobal"], "<div class=\"nx-campo\">\n                                    <label for=\"evaDolor\" class=\"nx-campo__etiqueta\">EVA Dolor (0-10)</label>\n                                    <input type=\"number\" id=\"evaDolor\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div><div class=\"nx-campo\">\n                                    <label for=\"evaGlobal\" class=\"nx-campo__etiqueta\">EVA Global del Paciente (0-10)</label>\n                                    <input type=\"number\" id=\"evaGlobal\" min=\"0\" max=\"10\" step=\"0.1\" class=\"nx-campo__control\">\n                                </div>"], "Sequedad": [["evaSequedadOral", "evaSequedadOcular"], "<div class=\"nx-campo\">\n                            <label for=\"evaSequedadOral\" class=\"nx-campo__etiqueta\"> EVA Sequedad oral (0-10):</label>\n                            <input type=\"number\" id=\"evaSequedadOral\" step=\"0.1\" min=\"0\" max=\"10\" placeholder=\"Sequedad oral\" class=\"nx-campo__control\">\n                        </div><div class=\"nx-campo\">\n                            <label for=\"evaSequedadOcular\" class=\"nx-campo__etiqueta\"> EVA Sequedad ocular (0-10):</label>\n                            <input type=\"number\" id=\"evaSequedadOcular\" step=\"0.1\" min=\"0\" max=\"10\" placeholder=\"Sequedad ocular\" class=\"nx-campo__control\">\n                        </div>"], "EVA Sjögren": [["evaFatigaSjogren", "evaDolorSjogren", "evaGlobalSjogren"], "<div class=\"nx-campo\">\n                            <label for=\"evaFatigaSjogren\" class=\"nx-campo__etiqueta\"> EVA Fatiga (0-10):</label>\n                            <input type=\"number\" id=\"evaFatigaSjogren\" step=\"0.1\" min=\"0\" max=\"10\" placeholder=\"Fatiga\" class=\"nx-campo__control\">\n                        </div><div class=\"nx-campo\">\n                            <label for=\"evaDolorSjogren\" class=\"nx-campo__etiqueta\"> EVA Dolor (0-10):</label>\n                            <input type=\"number\" id=\"evaDolorSjogren\" step=\"0.1\" min=\"0\" max=\"10\" placeholder=\"Dolor\" class=\"nx-campo__control\">\n                        </div><div class=\"nx-campo\">\n                            <label for=\"evaGlobalSjogren\" class=\"nx-campo__etiqueta\"> EVA Global (0-10):</label>\n                            <input type=\"number\" id=\"evaGlobalSjogren\" step=\"0.1\" min=\"0\" max=\"10\" placeholder=\"Valoración global\" class=\"nx-campo__control\">\n                        </div>"]}, motives=[["A01", "Preconsulta y PROs"], ["A02", "Seguimiento enfermero"], ["A03", "Estudio previo y vigilancia"], ["A04", "Pruebas, lecturas y procedimientos"], ["A05", "Preparación del inicio"], ["A06", "Educación, técnica y refuerzo"], ["A07", "Administración y Hospital de Día"], ["A08", "Control tras inicio o cambio"], ["A09", "Renovación y acceso a medicación"], ["A10", "Demanda no programada"], ["A11", "Incidencia clínica o de seguridad"], ["A12", "Coordinación y gestión indirecta"], ["A13", "Acogida breve opcional"], ["A14", "Situaciones específicas"]];
const icon=(k)=>'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+({
 user:'M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 7v5l3 2',
 list:'M8 5H5v16h14V5h-3 M9 3h6v4H9z M9 12h6 M9 16h6',
 add:'M5 12h14M12 5v14',down:'M5 9l7 7 7-7',pulse:'M2 12h6l3-9 4 18 3-9h4',
 book:'M12 6C8 3 6 4 2 4v15c4-1 6-1 10 2 4-3 6-3 10-2V4c-4-1-6-1-10 2v15',
 file:'M5 2h10l4 4v16H5z M14 2v5h5 M9 12h6 M9 16h4',ok:'M4 12l5 5L20 6',
 arrow:'M4 12h16 M14 6l6 6-6 6',talk:'M4 4h16v13H9l-5 4z M8 9h8 M8 13h5',folder:'M3 5h7l2 3h9v12H3z'
})[k]+'"/></svg>';
const escapeText=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),e=escapeText;
const act=(cmd,label,style='discreto')=>'<button class="nx-boton nx-boton--'+style+' nx-boton--pequeno" data-do="'+cmd+'">'+label+'</button>';
const option=(v,label,sel)=>'<option value="'+e(v)+'" '+(sel===v?'selected':'')+'>'+e(label)+'</option>';
function get(path){return path.split('.').reduce((x,k)=>x?.[k],s)}
function set(path,v){let a=path.split('.'),last=a.pop(),x=a.reduce((o,k)=>o[k],s);x[last]=v}
const chip=(a,l,on)=>'<button type="button" class="pv-chip" data-do="'+a+'" aria-pressed="'+!!on+'"><span class="pv-chip__mark" aria-hidden="true"></span>'+e(l)+'</button>'
function group(key,label,ls,m=false){
 let v=get(key);return '<div class="question" role="group" aria-label="'+e(label)+'"><div class="label">'+label+(m?' <small>Varias opciones</small>':'')+'</div><div class="pv-chips">'+ls.map((x,i)=>chip((m?'multi:':'pick:')+key+':'+x,x,m?(v||[]).includes(x):v===x)).join('')+'</div></div>'
}
function sel(key,l,ls,empty='Seleccionar…'){
 let v=get(key);return '<label class="nx-campo"><span class="nx-campo__etiqueta">'+l+'</span><select data-key="'+key+'" class="nx-campo__control">'+(empty?option('',empty,v):'')+ls.map(x=>typeof x==='string'?option(x,x,v):option(...x,v)).join('')+'</select></label>'
}
const input=(key,l,type='number',attrs='')=>'<label class="nx-campo"><span class="nx-campo__etiqueta">'+l+'</span><input type="'+type+'" class="nx-campo__control" data-key="'+key+'" value="'+e(get(key))+'" '+attrs+'></label>';
const strip=(t,w='')=>'<p class="hint '+w+'">'+t+'</p>'
function openModal(h,html,buttons=''){
 $('modalHead').textContent=h;$('modal').innerHTML=html;$('buttons').innerHTML=buttons;$('dialogMsg').textContent='';if(!$('dlg').open)$('dlg').showModal();$('dlg').scrollTop=0
}
async function copy(note=false){
 if(issues().length){check();return}
 let value=note==='headers'?Object.keys(rowData()).join('\t'):note?preview:Object.values(rowData()).join('\t')
 const ok=note==='headers'?'Cabeceras copiadas.':note?'Nota de ejemplo copiada.':'Fila de ejemplo copiada. Pégala una vez en una hoja vacía, fuera de los libros asistenciales.'
 try{
  if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(value)
  else throw Error('Copia manual')
  if($('dlg').open)$('dialogMsg').textContent=ok
  else $('barText').innerHTML='<b class="ready">'+ok+'</b>'
 }catch{
  openModal('Copia manual de prueba','<p>El navegador no ha permitido la copia automática. Pulsa Ctrl+C o ⌘C para copiar la selección. Utiliza solo una hoja de prueba vacía.</p><textarea id="manual" readonly></textarea>',act('close','Volver al formulario','secundario'))
  $('manual').value=value;$('manual').select()
 }
}
const day='2026-12-28',fmt=v=>v?v.split('-').reverse().join('/'):'Sin fecha',yes=['Sí','No','No consta'],present=x=>x!==''&&x!=null,show=x=>present(x)?e(x):'—'
const cases=[
 ['Cáceres','Vigilancia','ar','AR','014','REU-014','Tratamiento A','Revisa qué ha cambiado desde la última lectura del libro. La analítica y Preventiva llevan seguimientos distintos.'],
 ['Mérida','Pruebas y cita','espa','EspA axial','032','REU-032','Tratamiento B','Una misma solicitud reúne un IGRA sin informe, un Mantoux con lectura pendiente y Preventiva sin cita.'],
 ['Badajoz','Dos criterios','aps','APs','025','REU-025','Tratamiento C','La extracción general consta. Falta el IGRA. Reuma y Farmacia han registrado situaciones vacunales distintas.'],
 ['Mérida','Inicio y técnica','aps','APs','046','REU-046','Tratamiento D','La dispensación ya consta. Comprueba qué se enseñó, quién practicó y si hay evidencia de la primera administración.'],
 ['Cáceres','Reapertura','ar','AR','014','REU-014-B','Tratamiento E','Mismo paciente, otra solicitud. Hay nueva información tras el primer OK. Conserva el historial y prepara el aviso a Farmacia.'],
 ['Badajoz','Anticipación','ar','AR','067','','','La preparación se ha iniciado antes de tener una solicitud médica. Mantén su identificador propio.'],
 ['Cáceres','Cruce ambiguo','ar','AR','014','','','Hay dos solicitudes del mismo paciente. El documento recibido no indica a cuál pertenece.']
]
const titles=['Estudio previo','Preventiva','Inicio y técnica','Tareas y entrega'],areas=['Estudio y pruebas','Preventiva y vacunas','Inicio y educación','Continuidad y entrega']
const tests={lab:'Analítica',igra:'IGRA · QuantiFERON',vhb:'VHB',vhc:'VHC',vih:'VIH',rx:'Radiografía de tórax',mant:'Mantoux',rep:'Mantoux · repetición'}
const vaccine={varicela:'Varicela',parotiditis:'Parotiditis',sarampion:'Sarampión',rubeola:'Rubéola',zoster:'Herpes zóster'}
const values={lab:['PENDIENTE','SOLICITADA','OK','ALTERADA / REVISIÓN MÉDICA','NO PRECISA'],igra:['PENDIENTE','NEGATIVO','POSITIVO','POSITIVO - PROFILAXIS REALIZADA','NO PRECISA'],ser:['PENDIENTE','NEGATIVO','POSITIVO','NO PRECISA'],mp:['Pendiente','Solicitada','Citada','Bloqueo','OK prebiológico','No precisa']}
const teams=['Enfermería de Reuma','Reumatología','Medicina Preventiva','Farmacia Hospitalaria','Hospital de Día','Atención Primaria','Laboratorio','Admisión'],sources=['Informe de laboratorio','Historia clínica','Indicación de Reuma','Informe de Preventiva','Registro de Enfermería','Comunicación de Farmacia','Documento de AP','Sin documento'],phases=['Por comprobar','Pendiente de petición','Solicitada','Con cita','Realizada sin informe','Informe disponible','No precisa'],reading=['Pendiente de aplicación','Aplicado · sin lectura','Lectura realizada','No acudió a lectura','Lectura no disponible','No precisa']
const names=['CIP de prueba','Patología','Fármaco','Fecha inclusión','Analítica','IGRA','VHB','VHC','VIH',...Object.values(vaccine),'Med. Preventiva / AP / Estado vacunal','Apto para iniciar desde','Estado','Fecha OK proceso','Observación prebiológico','Motivo de vigilancia o bloqueo','Servicio','solicitud_id']
let id,p,s,orig,active,dirty,expanded,preview,opened,history=[],before
const isMant=k=>['mant','rep'].includes(k),opts=k=>values[k]||values.ser,pre=()=>id===5,conflict=()=>id===6||s.match==='Dudosa',bio=()=>!!p[5]&&!conflict(),ref=()=>p[5]||'PREP-'+p[4]
const control=(key,label,ls)=>sel(key,label,ls,'Seleccionar…'),date=(key,l,max=day)=>input(key,l,'date',max?'max="'+max+'"':''),grid=(...x)=>'<div class="grid mt">'+x.join('')+'</div>',buttons=(key,l,ls)=>'<div class="mt">'+group(key,l,ls)+'</div>'
const doneTest=(k)=>({phase:'Informe disponible',source:k==='rx'?sources[1]:sources[0],value:k==='lab'?'OK':k==='rx'?'Informe incorporado':'NEGATIVO',performed:'2026-12-11',emission:'2026-12-14',review:'Revisado',who:teams[1],when:'2026-12-15',report:'INF-'+p[4]+'-'+k})
function initial(n){
 const ok=[3,4].includes(n),test={}
 for(let k of ['lab','igra','vhb','vhc','vih'])test[k]=doneTest(k)
 if(n===0)test.igra={phase:phases[4],source:sources[4],performed:'2026-12-22',value:'PENDIENTE'}
 if(n===1){test.igra={phase:phases[4],performed:'2026-12-22',source:sources[4],value:'PENDIENTE'};test.mant={phase:reading[1],applied:'2026-12-27',planned:'2026-12-29',place:teams[4],source:sources[4]};test.rx=doneTest('rx')}
 if(n===2){test.igra={phase:phases[2],requested:'2026-12-16',source:sources[2],value:'PENDIENTE'};test.rx=doneTest('rx')}
 if(n===5||n===6){for(let k of Object.keys(test))delete test[k];if(n===5)test.lab={phase:'Solicitada',requested:'2026-12-22',source:sources[2],value:'SOLICITADA'}}
 let mp={stage:ok?'Informe disponible':n===0?'Citada':n===2?'Informe disponible':n===5?'Por comprobar':'Solicitada',value:ok?'OK prebiológico':n===0?'Citada':n===2?'Bloqueo':n===5?'Pendiente':'Solicitada',provider:teams[2],cart:'Sin revisar',dispute:n===2?'Sí':'No consta',source:sources[1]}
 if(n!==5)mp.requested='2026-12-10'
 if(n===0)mp.appointment='2027-01-08'
 if(ok||n===2)Object.assign(mp,{source:sources[3],report:'2026-12-16',cart:'Revisada',varicela:'Sí',rubeola:'Sí',zoster:'No',sarampion:'Sí',parotiditis:'No'})
 if(n===2)Object.assign(mp,{a:'Reuma · figura revisión realizada',b:'FH · pendiente de aclaración vacunal',resolution:'Pendiente de contrastar'})
 if(n===6)mp={}
 return {match:'',date:day,time:'09:30',channel:n===3?'Presencial':'Revisión documental',scope:n===3?'Preparación del inicio':n===5?'Estudio anticipado':'Vigilancia',source:'',test,mp,from:ok?'2026-12-20':'',fromSource:ok?'Indicación de Reuma':'',firstOK:ok?'2026-12-17':'',included:n===6?'':n===5?'2026-12-22':'2026-12-10',requested:n>=5?'':'2026-12-09',start:n===3?{valid:'Confirmada',validDate:'2026-12-21',validSource:'Registro de FH',disp:'Confirmada',dispDate:'2026-12-23',dispSource:'Registro de FH',first:'Sin confirmar',training:'Pendiente'}:{},tasks:{},handoff:{},reopen:n===4?'Nueva información pendiente':'',decision:'',notes:'',checks:{},exception:''}
}
function columns(x){
 let t=x.test,m=x.mp
 return ['DEMO-'+p[4],p[3],p[6],x.included,...['lab','igra','vhb','vhc','vih'].map(k=>t[k]?.value||''),...Object.keys(vaccine).map(k=>m[k]||''),m.value,x.from,id===4?'OK FARMACIA':'EN VIGILANCIA',x.firstOK,'',id===4?'':'IGRA pendiente','REUMATOLOGÍA',p[5]]
}
function init(n){window.registroClave=parent.clave();
 id=n;p=cases[id];s=initial(n);orig=structuredClone(s);before=columns(orig);active=[0,0,1,2,0,0,0][n];expanded=dirty=false;opened=n===1?'mant':n===5?'lab':'';history=[]
 $('case').value=n;$('notice').textContent='';$('brief').innerHTML='<b>'+p[0]+' · '+p[1]+'</b><br>'+p[7]
 $('dx').textContent=p[0]
 let v={idPaciente:'DEMO-'+p[4],nombrePaciente:'Paciente ficticio '+p[4],fechaVisita:day,sexoPaciente:'',fechaNacimiento:'',fechaInicioTratamiento:'',tratamientoActual:'Sin dato de uso actual',diagnosticoPrimario:p[2],diagnosticoSecundario:'No consta'}
 for(let [k,x] of Object.entries(v))$(k).value=x
 $('fechaVisita').readOnly=true
 $('ptitle').textContent='DEMO-'+p[4]+' · '+p[3]+' · '+(p[6]||'Sin fármaco vinculado')
 $('compact').innerHTML=n===6?'Dos coincidencias · REU-014 y REU-014-B. Falta identificar la solicitud.':'<b>'+ref()+'</b> · Reumatología · '+p[0]+' · '+(pre()?'Estudio previo sin solicitud':'Solicitud médica '+fmt(s.requested))+' · Inclusión '+fmt(s.included)
 $('order').innerHTML=n===6?'<b>Asociación bloqueada</b>':n===0||n===4?'<div><small>Lectura v12 simulada · 27/12</small><b>'+before[16]+'</b></div><div><small>Primer OK histórico</small><b>'+(s.firstOK?fmt(s.firstOK):'No consta')+'</b></div>'+act('v12','Ver las 22 columnas','secundario'):'<div><small>Contexto de Reuma · lectura simulada</small><b>'+['','','Analítica registrada · Preventiva por contrastar','Preparación del inicio · dispensación registrada','','Anticipación · indicación de estudio'][n]+'</b></div>'+act('v12','Correspondencia v12','secundario')
 fold();render();window.scrollTo(0,0)
}
function fold(){$('cab').hidden=!expanded;$('compact').hidden=expanded;$('fold').textContent=expanded?'Contraer ficha':'Ver ficha de Reuma';$('fold').setAttribute('aria-expanded',expanded)}
function banner(){
 return '<section class="pane" id="contacto"><div class="row spread"><h2 class="seccion-titulo">Acto de Enfermería</h2><small>28/12/2026 · DEMO 01</small></div>'+grid(control('match',pre()?'Ficha y preparación':'Ficha y solicitud',id===6?['Dudosa']:['Comprobadas','Dudosa']),control('channel','Canal',['Revisión documental','Presencial','Teléfono','Videollamada']),control('scope','Motivo',pre()?['Estudio anticipado']:['Vigilancia','Procedimiento o lectura','Preparación del inicio','Educación y técnica','Comprobación de inicio','Revisión tras cambio']),input('time','Hora','time'))+'</section>'
}
const possible=k=>k!=='rep'||s.test.mant
const normal=x=>x.phase==='Informe disponible',np=x=>x.phase==='No precisa'
function pendingTest(k,x){
 if(np(x))return x.source&&x.source!=='Sin documento'?'':'Justificar la excepción'
 if(isMant(k))return x.phase!==reading[2]?(x.phase===reading[0]?'Comprobar aplicación':x.phase===reading[3]?'Reprogramar lectura':'Comprobar lectura'):x.review!=='Revisado'||['Pendiente','No interpretable'].includes(x.interpret)?'Verificar revisión de lectura':''
 if(!normal(x))return ({'Por comprobar':'Aclarar indicación','Pendiente de petición':'Confirmar petición','Solicitada':'Confirmar realización','Con cita':'Verificar asistencia','Realizada sin informe':'Localizar informe'})[x.phase]||'Revisar requisito'
 if(!x.value||['PENDIENTE','SOLICITADA'].includes(x.value))return 'Confirmar resultado'
 if(x.value==='ALTERADA / REVISIÓN MÉDICA'||(k==='igra'&&x.value==='POSITIVO'))return 'Comprobar resolución documentada'
 if(x.review!=='Revisado'||x.value==='Revisión solicitada')return 'Confirmar revisión'
 return ''
}
function tasks(){
 if(conflict())return {identity:['Identificación','Aclarar la solicitud con el servicio']}
 let a={},m=s.mp,b=s.start
 for(let [k,x] of Object.entries(s.test)){let why=pendingTest(k,x);if(why)a[k]=[tests[k],why]}
 if(!['Informe disponible','No precisa'].includes(m.stage))a.mp=['Preventiva',m.stage==='Citada'?'Comprobar asistencia e informe':m.stage==='Solicitada'?'Reclamar cita':'Verificar petición o informe']
 if(m.dispute==='Sí'&&m.resolution!=='Criterio documentado')a.dispute=['Discrepancia','Contrastar la indicación con los equipos']
 if(m.value==='Bloqueo'||(m.stage==='Informe disponible'&&!['OK prebiológico','No precisa'].includes(m.value)))a.cart=['Estado vacunal','Revisar la situación documentada']
 if(s.from>day)a.from=['Fecha indicada','Comprobar la fecha autorizada']
 if(s.reopen&&!(s.handoff.state==='Con respuesta'&&s.handoff.subject==='Reapertura tras nuevo dato'&&s.handoff.answer==='Revisión realizada'))a.reopen=['Reapertura','Comunicar el cambio y comprobar respuesta de FH']
 if(bio()&&Object.keys(b).length){
 if(b.valid==='Pendiente'||b.valid==='Sin confirmar')a.valid=['Validación de FH','Aclarar la validación']
 if(b.disp==='Pendiente'||b.disp==='Sin confirmar')a.disp=['Dispensación','Comprobar la dispensación']
 if(b.training==='Pendiente'||b.training==='Derivada')a.edu=['Formación','Coordinar la formación']
 if(b.reinforce==='Sí'||b.reinforce==='Pendiente de valorar'||b.understand==='Dudas pendientes'||b.practice==='Con dificultad'||b.autonomy==='Precisa ayuda')a.reinforce=['Refuerzo','Comprobar práctica y autonomía']
 if(b.first!=='Confirmada')a.first=['Inicio real','Confirmar la primera administración']
 }
 if(s.handoff.state&&['Preparado','Enviado'].includes(s.handoff.state)&&!a.reopen)a.fh=['Entrega a FH','Comprobar recepción']
 if(s.extra)a.extra=['Otra gestión',s.extra]
 return a
}
const pendingCount=()=>Object.keys(tasks()).length
function statusCard(){
 let a=tasks(),n=Object.keys(a).length
 return '<div class="overview '+(n?'':'empty')+'"><div>'+icon('clock')+'<b>'+n+' '+(n===1?'asunto abierto':'asuntos abiertos')+'</b><span>'+e(Object.values(a).map(x=>x[0]).join(' · ')||'Sin tareas detectadas. No equivale a aptitud.')+'</span></div>'+act('step:3','Revisar tareas '+icon('arrow'))+'</div>'
}
function testCard(k,x){
 let why=pendingTest(k,x),m=isMant(k)
 return '<div class="testitem"><button class="testrow" data-do="open:'+k+'" aria-expanded="'+(opened===k)+'"><strong>'+tests[k]+'</strong><span>'+e(x.phase)+'</span><span class="'+(why?'amber':'')+'">'+e(why||((x.value||x.interpret||'Excepción documentada')+' · '+(x.review||'Justificada')))+'</span>'+icon('down')+'</button>'+(opened===k?testEditor(k,x):'')+'</div>'
}
function testEditor(k,x){
 let l='test.'+k+'.',m=isMant(k),h=grid(control(l+'phase','Situación',m?reading:phases),control(l+'source',np(x)?'Quién documenta la excepción':'Fuente',sources))
 if(!np(x)){
 if(m){
 if(x.phase!==reading[0])h+=grid(date(l+'applied','Aplicación'),control(l+'place','Dónde se aplicó',[teams[0],teams[4],teams[5],'Otro centro']),date(l+'planned','Lectura prevista',''))
 if(x.phase===reading[2])h+=grid(date(l+'actual','Lectura efectiva'),input(l+'mm','Induración · mm','number','min="0" step="1"'),control(l+'interpret','Interpretación del informe',['Negativa','Positiva','No interpretable','Pendiente']))
 if(k==='mant'&&!s.test.rep)h+=act('include:rep','Registrar repetición vinculada','secundario')
 if(k==='rep')h+=strip('Prueba previa · '+ref()+'-mant. La repetición conserva la lectura original.')
 }else{
 if(['Solicitada','Con cita','Realizada sin informe','Informe disponible'].includes(x.phase))h+=grid(date(l+'requested','Petición · si consta'),x.phase==='Con cita'?date(l+'appointment','Cita',''):'',normal(x)||x.phase===phases[4]?date(l+'performed','Realización o extracción · si consta'):'',control(l+'place','Lugar · si consta',[teams[0],teams[4],teams[5],'Extracciones','Radiología','Otro centro']))
 if(normal(x))h+=grid(date(l+'emission','Fecha del informe'),control(l+'report','Referencia del informe',[...new Set(['INF-'+p[4]+'-'+k,'INF-'+p[4]+'-'+k+'-2','Informe externo de prueba'])]),control(l+'value',k==='lab'?'Conformidad registrada':'Resultado literal',k==='rx'?['Informe incorporado','Revisión solicitada']:opts(k).filter(v=>v!=='NO PRECISA')))
 }
 if(normal(x)||x.phase===reading[2])h+=grid(control(l+'review','Revisión documentada',['Pendiente','Revisado','No consta']),x.review==='Revisado'?control(l+'who','Quién revisó',teams):'',x.review==='Revisado'?date(l+'when','Fecha de revisión'):'')
 }
 return '<div class="editor">'+h+'<div class="row spread mt"><small>'+ref()+'-'+k+' · '+(orig.test[k]?'Dato de partida conservado':'Añadido en esta gestión')+'</small><div class="row">'+(!orig.test[k]?act('drop:'+k,'Retirar'):'')+act('open:'+k,'Contraer','secundario')+'</div></div></div>'
}
function study(){
 return '<div class="row spread"><h3>Estudio prebiológico</h3>'+act('add',icon('add')+'Añadir requisito','secundario')+'</div><p class="muted mt">Abre una fila para registrar la petición, la prueba y su revisión. Solo se muestran los requisitos vinculados al ejemplo.</p>'+(s.reopen?strip('Hay información posterior al primer OK. La lectura anterior se conserva. '+act('compare','Ver historial'),'warn'):'')+'<div class="matrix"><div class="testrow colhead"><span>Requisito</span><span>Situación</span><span>Resultado o próxima gestión</span></div>'+Object.entries(s.test).map(([k,x])=>testCard(k,x)).join('')+'</div>'+grid(control('checks.action','Actuación de hoy',['Revisión documental','Verificación de resultados','Extracción realizada','Aplicación registrada','Lectura realizada','Reclamación de informe','Actualización de requisitos','Sin intervención en pruebas']),control('checks.review','Resultado de la revisión',['Queda pendiente','Datos contrastados','Requiere revisión médica','No revisado hoy']))+
 (s.firstOK?'<div class="mt">'+(s.reopen?control('reopen','Motivo de reapertura',['Nueva información pendiente','Nuevo informe','Cambio de criterio','Incidencia comunicada']):act('reopen','Reabrir por nueva información','secundario'))+'</div>':'')
}

function prevention(){
 let x=s.mp,a='mp.',h='<h3>Medicina Preventiva y Atención Primaria</h3>'+grid(control(a+'provider','Equipo de referencia',[teams[2],teams[5],teams[1]]),control(a+'stage','Situación de la petición',['Por comprobar','Solicitada','Citada','Atendida sin informe','Informe disponible','No precisa']),control(a+'source','Fuente',sources))
 if(!['Por comprobar','No precisa'].includes(x.stage))h+=grid(date(a+'requested','Petición · si consta'),x.stage!=='Solicitada'?date(a+'appointment','Fecha de la cita',''):'',x.stage==='Informe disponible'?date(a+'report','Fecha del informe'):'')
 h+='<div class="out"><h3>Cartilla y antecedentes</h3><p class="muted mt">Varicela, parotiditis, sarampión y rubéola recogen antecedentes. Zóster recoge vacunación. Los cinco datos son informativos en v12.</p>'+grid(control(a+'cart','Cartilla',['Sin revisar','Revisada','No disponible','Datos discordantes']),control(a+'value','Estado vacunal registrado · O',values.mp))+'<div class="vx">'+Object.entries(vaccine).map(([k,l])=>control(a+k,k==='zoster'?'Vacuna de zóster':l,yes)).join('')+'</div>'
 if(x.zoster==='Sí')h+=grid(control(a+'dose','Dosis acreditada',['Primera','Segunda','No consta']),date(a+'date','Fecha de vacunación · si consta'))
 h+='</div><div class="out"><h3>Fechas y discrepancias</h3>'+grid(date('from','Apto para iniciar desde · si se ha documentado',''),control('fromSource','Fuente de la fecha',sources.slice(1,-1)))+buttons(a+'dispute','¿Hay criterios o documentos discordantes?',yes)
 if(x.dispute==='Sí')h+=strip('Registra las dos versiones. No se aplica una espera vacunal automática.','warn')+grid(control(a+'a','Primer dato',['Reuma · figura revisión realizada','Reuma · no consta espera','Preventiva · consta fecha','AP · cartilla revisada']),control(a+'b','Segundo dato',['FH · pendiente de aclaración vacunal','Preventiva · informe pendiente','Cartilla · falta información','Reuma · consta otra fecha']),control(a+'resolution','Conciliación',['Pendiente de contrastar','Consulta realizada','Criterio documentado']))+(x.resolution==='Criterio documentado'?grid(control(a+'resolvedBy','Equipo que documenta',teams),date(a+'resolvedAt','Fecha del acuerdo'),control(a+'resolved','Resultado documentado',['Se mantiene la espera','Se actualiza la fecha','Se mantiene la revisión','Se aclara la discrepancia'])):'')
 return h+'</div>'
}
function starting(){
 if(!bio())return strip('Esta preparación aún no tiene solicitud médica. Se conserva como episodio propio. La vinculación posterior queda fuera de esta maqueta.','warn')
 const x=s.start,a='start.'
 let h='<h3>Hitos del inicio</h3><p class="muted mt">Cada hito necesita su propia fuente. El primer OK, la validación y la dispensación no acreditan la administración.</p>'
 for(let [k,l] of [['valid','Validación por Farmacia'],['disp','Primera dispensación'],['first','Primera administración real']]){
 h+='<div class="milestone">'+grid(control(a+k,l,['Sin confirmar','Pendiente','Confirmada','No realizada']),x[k]==='Confirmada'?date(a+k+'Date','Fecha efectiva'):'',x[k]==='Confirmada'?control(a+k+'Source','Fuente',k==='first'?['Registro de administración','Observación directa','Informe de Hospital de Día','Confirmación del paciente','Registro de AP']:['Registro de FH','Comunicación de Farmacia']):'')+'</div>'
 }
 if(x.first==='Confirmada')h+=grid(date(a+'confirmed','Confirmado el'),control(a+'by','Quién administró',['Paciente','Persona cuidadora',teams[0],teams[4],teams[5],'Otro equipo']),control(a+'site','Lugar',['Domicilio','Reumatología','Hospital de Día','Centro de salud','Otro centro']))
 if(x.first==='No realizada'||x.first==='Pendiente')h+=control(a+'reason','Motivo documentado',['Pendiente de dispensación','Falta formación','Cita pendiente','Indicación del equipo','Decisión del paciente','Motivo desconocido'])
 if(id===3)h+='<div class="out row spread"><div><b>Educación y técnica · ENF-03.5</b><p class="muted mt">Puedes recuperar este registro para ampliarlo por aprendiz. El detalle se prepara en Educación.</p></div>'+(s.match==='Comprobadas'?act('educar','Abrir educación y técnica','secundario'):strip('Comprueba primero la ficha y la solicitud.'))+'</div>'
 h+='<div class="out"><h3>Educación y técnica</h3>'+buttons(a+'training','Intervención',['Pendiente','Inicial','Refuerzo','Derivada','No procede'])
 if(x.training==='Derivada')h+=grid(control(a+'team','Equipo previsto',teams),date(a+'appointment','Cita · si consta',''))
 if(['Inicial','Refuerzo'].includes(x.training)){
 h+=grid(control(a+'recipient','Destinatario',['Paciente','Persona cuidadora','Ambos']),control(a+'method','Método',['Explicación verbal','Demostración','Explicación y práctica','Material audiovisual']),control(a+'material','Material entregado',['Guía impresa','Enlace','Material de práctica','Ninguno']))+group(a+'topics','Contenidos abordados',['Uso según prescripción','Conservación','Administración','Eliminación','Seguimiento','Señales de alarma','Vías de contacto'],true)
 h+=grid(control(a+'understand','Comprensión',['Explica sin ayuda','Necesita apoyo','Dudas pendientes','Sin comprobar']),control(a+'device','Dispositivo mostrado',['Pluma','Jeringa','Otro','Ninguno']),control(a+'demo','Demostración realizada',yn()),control(a+'practice','Práctica observada',['No observada','Sin dificultad','Con dificultad']))
 if(['Sin dificultad','Con dificultad'].includes(x.practice))h+=grid(control(a+'learner','Quién practicó',['Paciente','Persona cuidadora','Ambos']),control(a+'simulation','Material utilizado',['Dispositivo de entrenamiento','Dispositivo real','Otro']),control(a+'autonomy','Autonomía observada',['Autónomo','Precisa ayuda','No valorable']))
 else h+=strip('Autonomía sin valorar. Una explicación o demostración por sí sola no acredita una práctica autónoma.')
 if(x.practice==='Con dificultad'||x.autonomy==='Precisa ayuda')h+=buttons(a+'difficulty','Dificultad principal',['Manipulación','Visión','Comprensión','Temor','Secuencia de pasos','Otra'])
 h+=buttons(a+'reinforce','¿Necesita refuerzo?',['Sí','No','Pendiente de valorar'])
 if(x.reinforce==='Sí')h+=control(a+'next','Próxima intervención',['Repetir demostración','Observar práctica','Entrenar a la persona cuidadora','Revisar dudas'])
 }
 return h+'</div><div class="out"><h3>Coordinación de citas</h3>'+grid(control(a+'booking','Organización acordada',['Citas agrupadas','Citas separadas','Sin cita coordinada','Pendiente de confirmar','No procede']),control(a+'route','Punto de atención previsto',[teams[0],teams[4],teams[5],teams[3],'Domicilio','Por acordar']),date(a+'visit','Fecha prevista · si consta',''))+'</div>'
}
const yn=()=>['Sí','No','Sin comprobar']
const actions=['Comprobar resultado','Reclamar cita','Revisar historia','Confirmar lectura','Consultar al equipo','Contactar con el paciente','Confirmar recepción','Revisar la técnica','Confirmar administración','Conciliar identidad']
function follow(){
 let a=tasks(),h='<div class="row spread"><h3>Seguimiento de esta gestión</h3>'+act('extra',s.extra?'Retirar tarea adicional':'+ Otra tarea','secundario')+'</div>'
 if(s.extra)h+=control('extra','Otra gestión',['Verificar transporte','Confirmar cita conjunta','Revisar incidencia','Revisar documentación'])
 if(!Object.keys(a).length)h+=strip('No se han detectado tareas abiertas. El cierre de esta gestión no autoriza el tratamiento.')
 for(let [k,[l,w]] of Object.entries(a)){
 let z='tasks.'+k+'.',t=s.tasks[k]||{}
 h+='<div class="task"><div class="row spread"><b>'+l+'</b><span>'+w+'</span></div>'+grid(control(z+'action','Próxima acción',actions),control(z+'owner','Responsable propuesto',teams),control(z+'accepted','Aceptación',['Pendiente','Aceptada']),date(z+'date','Revisar el',''))+(t.accepted==='Aceptada'?grid(date(z+'acceptedAt','Aceptada el'),control(z+'proof','Constancia',['Registro del servicio','Confirmación verbal','Acuse escrito'])):'')+'<small>'+((t.accepted==='Aceptada'&&t.proof&&t.acceptedAt)?'Responsable confirmado · '+e(t.owner||'Falta identificar'):'Hasta confirmar la aceptación, Enfermería conserva el seguimiento.')+'</small></div>'
 }
 if(conflict())return h+strip('Una sola ficha puede tener varias solicitudes. Hasta aclararlo solo se puede copiar una gestión de conciliación sin información clínica.','warn')
 let f=s.handoff
 if(bio())h+='<div class="out"><h3>Comunicación con Farmacia</h3>'+grid(control('handoff.state','Situación real',['Sin preparar','Preparado','Enviado','Recepción confirmada','Con respuesta','No procede']),f.state&&!['Sin preparar','No procede'].includes(f.state)?control('handoff.subject','Asunto',['Pendientes de estudio','Aclaración vacunal','Reapertura tras nuevo dato','Documentación disponible','Coordinación de cita','Inicio comunicado']):'')+(['Enviado','Recepción confirmada','Con respuesta'].includes(f.state)?grid(control('handoff.channel','Canal utilizado',['Teléfono','Sistema corporativo','Presencial','Libro compartido']),date('handoff.sent','Enviado el')):'')+(['Recepción confirmada','Con respuesta'].includes(f.state)?grid(date('handoff.received','Recepción acreditada'),f.state==='Con respuesta'?control('handoff.answer','Respuesta',['Pendiente de revisión','Revisión realizada','Solicitan información','Cita confirmada']):''):'')+'<p class="muted mt">Solo se documenta lo ocurrido. Copiar esta fila no envía un aviso a Farmacia.</p></div>'
 return h+'<div class="out"><h3>Resultado de Enfermería</h3>'+buttons('decision','Situación al terminar',['En vigilancia','Requiere valoración','Seguimiento y valoración','Gestión resuelta'])+(['Requiere valoración','Seguimiento y valoración'].includes(s.decision)?grid(control('team','Destinatario',teams),control('question','Qué se pide revisar',['Resultados','Indicación de prueba','Criterio vacunal','Incidencia del inicio','Dudas sobre la técnica','Fechas discrepantes'])):'')+grid(control('notes','Observación estructurada · opcional',['Cita reclamada','Paciente informado','Falta localizar informe','Refuerzo previsto','Aclaración solicitada','Pendiente de actualización del libro']))+'</div>'
}
function render(anchor){
 const pos=anchor?.getBoundingClientRect().top,k=anchor?.dataset.key,cmd=anchor?.dataset.do
 if(conflict())active=3
 $('form').innerHTML=banner()+'<section id="workspace" class="pane">'+(conflict()?strip('Vínculo dudoso. La información clínica está bloqueada. Solo se permite gestionar la identificación.','warn'):'' )+'<div id="status">'+statusCard()+'</div><div class="tabs big">'+titles.map((x,j)=>'<button data-do="step:'+j+'" aria-pressed="'+(j===active)+'" '+(conflict()&&j<3?'disabled':'')+'><span class="index">'+(j+1)+'</span>'+x+'</button>').join('')+'</div><div id="sub">'+[study,prevention,starting,follow][active]()+'</div><div class="out row spread">'+(active&&!conflict()?act('step:'+(active-1),'Volver'):'<small>Gestión de prueba · Sin conexión al libro real</small>')+(active<3?act('step:'+(active+1),titles[active+1]+icon('arrow'),'secundario'):act('review','Revisar entrega','secundario'))+'</div><div id="errors"></div></section><p class="muted">Solo datos ficticios. El borrador se mantiene al cambiar de módulo y se descarta al recargar la plataforma.</p>'
 $('nav').innerHTML='<div class="nx-shell__seccion"><h2 class="nx-shell__titulo">Esta solicitud</h2><div class="nx-shell__lista">'+[['top','Ficha y contacto','user'],['step:3','Tareas y entrega','clock'],['compare','Historial de cambios','list'],['centres','Circuitos por centro','folder']].filter(a=>!conflict()||['top','step:3','centres'].includes(a[0])).map(([v,l,g])=>'<button class="nx-shell__enlace" data-do="'+v+'">'+icon(g)+l+'</button>').join('')+'</div></div>'
 update()
 if(anchor){let x=k?document.querySelector('[data-key="'+k+'"]'):[...document.querySelectorAll('[data-do]')].find(x=>x.dataset.do===cmd)
 if(x){x.focus({preventScroll:true});window.scrollBy(0,x.getBoundingClientRect().top-pos)}}
}

const requestedReview=()=>['Requiere valoración','Seguimiento y valoración'].includes(s.decision)
function issues(){
 let out=[],add=(n,l)=>out.push([n,l]),need=(n,d,keys,l)=>{if(keys.some(k=>!present(d[k])||Array.isArray(d[k])&&!d[k].length))add(n,l)}
 if(!s.time||!s.channel||!s.scope)add(-1,'Completa el canal, el motivo y la hora.')
 if(!conflict()&&s.match!=='Comprobadas')add(-1,'Comprueba la ficha y '+(pre()?'la preparación.':'la solicitud.'))
 for(let [k,[l,w]] of Object.entries(tasks())){
 let t=s.tasks[k]||{};if(!(t.action&&t.owner&&t.date>=day&&t.accepted&&(t.accepted!=='Aceptada'||t.acceptedAt&&t.acceptedAt<=day&&t.proof)))add(3,l+' · completa acción, responsable, aceptación y fecha de revisión.')
 }
 if(conflict())return out
 for(let [k,x] of Object.entries(s.test)){
 let check=(...a)=>need(0,x,a,tests[k]+' · faltan datos de la prueba o de su revisión.')
 check('phase','source')
 if(np(x)&&x.source==='Sin documento')add(0,tests[k]+' · documenta quién indicó la excepción.')
 if(x.phase==='Con cita')check('appointment')
 if(isMant(k)&&!np(x)){
 if(x.phase!==reading[0])check('applied','place')
 if(x.phase===reading[2]){check('actual','mm','interpret','review');if(x.actual<x.applied||Number(x.mm)<0||!Number.isInteger(Number(x.mm)))add(0,'Revisa el orden y los milímetros de la lectura.')}
 if(x.planned<x.applied)add(0,'La cita de lectura es anterior a la aplicación.')
 if(k==='rep'&&(!s.test.mant?.applied||x.applied<s.test.mant.applied))add(0,'La repetición necesita una aplicación previa identificada.')
 }
 if(normal(x))check('emission','report','value','review')
 if(x.review==='Revisado')check('when','who')
 if(x.requested>x.performed||x.performed>x.emission||x.emission>x.when||x.actual>x.when)add(0,tests[k]+' · revisa la secuencia de fechas.')
 if([x.applied,x.actual,x.performed,x.emission,x.when,x.requested].some(v=>v>day))add(0,tests[k]+' · un hecho realizado no puede tener fecha futura.')
 if(x.source==='Sin documento'&&(normal(x)||x.phase===reading[2]))add(0,tests[k]+' · falta la fuente del resultado.')
 }
 let m=s.mp,x=s.start,f=s.handoff
 if(s.scope!=='Preparación del inicio'&&s.scope!=='Educación y técnica'&&s.scope!=='Comprobación de inicio')need(0,s.checks,['action','review'],'Indica qué se hizo hoy en el estudio y su resultado.')
 need(1,m,['stage','value','source'],'Revisa Preventiva y el estado vacunal.')
 if(m.stage==='Citada'&&!m.appointment)add(1,'Indica la fecha de la cita de Preventiva.')
 if(m.stage==='Informe disponible'&&!m.report)add(1,'Falta la fecha del informe de Preventiva.')
 if(['No precisa','Informe disponible'].includes(m.stage)&&m.source==='Sin documento')add(1,'Falta la fuente del informe o excepción de Preventiva.')
 if(m.dispute==='Sí'){need(1,m,['a','b','resolution'],'Describe ambos criterios y el estado de conciliación.');if(m.resolution==='Criterio documentado')need(1,m,['resolvedBy','resolvedAt','resolved'],'Completa el acuerdo documentado.')}
 if(m.requested>m.appointment||m.requested>m.report||[m.report,m.requested,m.date,m.resolvedAt].some(v=>v>day))add(1,'Revisa las fechas de Preventiva y vacunas.')
 if(!!s.from!==!!s.fromSource)add(1,'Indica conjuntamente la fecha autorizada y su fuente, o deja ambas vacías.')
 if(bio()&&(Object.keys(x).length||['Preparación del inicio','Educación y técnica','Comprobación de inicio'].includes(s.scope))){
 need(2,x,['first','training','valid','disp'],'Identifica los hitos de inicio, aunque estén sin confirmar.')
 for(let k of ['valid','disp','first'])if(x[k]==='Confirmada')need(2,x,[k+'Date',k+'Source'],'Cada hito confirmado necesita una fecha efectiva y su propia fuente.')
 if(x.first==='Confirmada'){
 need(2,x,['confirmed','by','site'],'Completa la confirmación de la administración.')
 if(x.firstDate>x.confirmed)add(2,'La confirmación es anterior a la administración.')
 if(s.from&&x.firstDate<s.from&&!requestedReview())add(3,'La administración precede a la fecha documentada. Deja una solicitud de valoración.')
 }
 if([x.confirmed,x.validDate,x.dispDate,x.firstDate].some(v=>v>day))add(2,'Revisa los hitos efectivos con fecha futura.')
 if(x.training==='Derivada')need(2,x,['team'],'Indica el destino de la formación.')
 if(['Inicial','Refuerzo'].includes(x.training)){
 need(2,x,['recipient','method','material','topics','understand','device','demo','practice','reinforce'],'Completa los datos de educación y técnica.')
 if(['Sin dificultad','Con dificultad'].includes(x.practice))need(2,x,['learner','simulation','autonomy'],'Documenta quién practicó, el material y la autonomía observada.')
 if(x.practice==='Con dificultad'||x.autonomy==='Precisa ayuda')need(2,x,['difficulty'],'Identifica la dificultad.')
 if(x.reinforce==='Sí')need(2,x,['next'],'Concreta el refuerzo.')
 if(['Revisión documental','Teléfono'].includes(s.channel)&&x.practice&&x.practice!=='No observada')add(2,'Revisa el canal. Para observar una práctica en este contacto hace falta un canal visual.')
 }
 }
 if(s.reopen&&s.handoff.state==='No procede')add(3,'Revisa el aviso a Farmacia tras la reapertura.')
 if(!s.decision)add(3,'Selecciona el resultado de la gestión.')
 if(s.decision==='Gestión resuelta'&&pendingCount())add(3,'Hay tareas pendientes. Mantén la vigilancia o pide valoración.')
 if(requestedReview())need(3,s,['team','question'],'Concreta el equipo y la petición de valoración.')
 if(bio()&&!f.state)add(3,'Indica si ha habido comunicación con Farmacia.')
 if(f.state&&!['Sin preparar','No procede'].includes(f.state)){
 need(3,f,['subject'],'Indica el asunto para Farmacia.')
 if(f.state!=='Preparado')need(3,f,['channel','sent'],'Registra canal y envío.')
 if(['Recepción confirmada','Con respuesta'].includes(f.state))need(3,f,['received'],'Indica la recepción acreditada.')
 if(f.state==='Con respuesta')need(3,f,['answer'],'Registra la respuesta.')
 if(f.sent>f.received||f.sent>day||f.received>day)add(3,'Revisa las fechas del envío y su recepción.')
 }
 return out
}
function update(){
 const errs=issues(),n=pendingCount()
 $('status').innerHTML=statusCard()
 $('barText').innerHTML=errs.length?'<b>'+n+' '+(n===1?'tarea':'tareas')+'</b> · '+errs.length+' puntos por revisar':'<b class="ready">Gestión lista para copiar</b> · '+n+(n===1?' tarea':' tareas')
 $('errors').innerHTML=(active===3?errs:errs.filter(([k])=>k===active)).map(([k,t])=>act('jump:'+k,icon('arrow')+e(t))).join('')
 $('errors').hidden=!$('errors').innerHTML
}
function check(){openModal('Antes de copiar',issues().map(([k,t])=>act('jump:'+k,icon('arrow')+e(t))).join(''),act('close','Volver al formulario','secundario'))}
function taskRows(){
 return Object.entries(tasks()).map(([k,[name,why]])=>{let v=s.tasks[k]||{};return {id:(conflict()?'SIN-VINCULO':ref())+'-'+k,asunto:name,motivo:why,...v,responsable:v.accepted==='Aceptada'&&v.proof&&v.acceptedAt?v.owner:teams[0]}})
}
function rowData(){
 let q=conflict(),a=q?{}:s.start,b=q?{}:s.mp,f=q?{}:s.handoff,testsNow=q?{}:s.test
 let fields={formulario:'ENF-03.4 DEMO',acto:q?'Conciliación':s.scope,centro:p[0],fecha:day,hora:s.time,canal:s.channel,autor:'ENF-DEMO-01',identidad:q?'Sin vincular':s.match,id_paciente:q?'':'DEMO-'+p[4],servicio:'REUMATOLOGÍA',preparacion_id:q?'':'PREP-'+(p[5]||p[4]),solicitud_id:q?'':p[5],fecha_medica:q?'':s.requested,inclusion:q?'':s.included,patologia:q?'':p[3],tratamiento:q?'':p[6],primer_OK:q?'':s.firstOK,apto_desde:q?'':s.from,fuente_fecha:q?'':s.fromSource,lectura_v12:!q&&[0,4].includes(id)?'2026-12-27':'',estado_leido:!q&&[0,4].includes(id)?before[16]:'',motivo_leido:!q&&[0,4].includes(id)?before[19]:'',reapertura:q?'':s.reopen}
 for(let k of Object.keys(tests)){let x=testsNow[k]||{};fields[k+'_fase']=x.phase||'';fields[k+'_resultado']=x.value||x.interpret||''}
 return {...fields,estado_mp:b.stage||'',estado_vacunal:b.value||'',validacion:a.valid||'',dispensacion:a.disp||'',administracion:a.first||'',inicio_real:a.firstDate||'',confirmacion:a.confirmed||'',autonomia:a.autonomy||'',educacion:a.training||'',entrega:f.state||'',decision:q?'Revisar identidad':s.decision,valoracion:q?'':s.team||'',asunto:q?'':s.question||'',observacion:q?'':s.notes,pendientes:pendingCount(),tareas_JSON:JSON.stringify(taskRows()),estudio_JSON:JSON.stringify(q?{}:{revision:s.checks,pruebas:testsNow}),preventiva_JSON:JSON.stringify(b),inicio_JSON:JSON.stringify(a),comunicacion_JSON:JSON.stringify(f),original_JSON:JSON.stringify(q?null:{test:orig.test,mp:orig.mp,start:orig.start,lectura:[0,4].includes(id)?before:null}),cambios_JSON:JSON.stringify(q?[]:history)}
}
function review(){
 if(!conflict()&&s.match!=='Comprobadas'){openModal('Comprueba la ficha','Verifica la identidad y el episodio antes de revisar la entrega.',act('jump:-1','Volver a la ficha','principal'));return}
 let t=taskRows(),err=issues(),q=conflict(),x=s.start,f=s.handoff
 let title=q?'Conciliación pendiente · documento sin vincular':'DEMO-'+p[4]+' · '+ref()+' · '+p[0]+' · '+p[6]
 let facts=q?[]:[s.scope+' · '+s.channel+' · '+(s.decision||'Cierre pendiente'),s.reopen?'Reapertura · '+s.reopen+' · primer OK conservado '+fmt(s.firstOK):'',s.from?'Fecha autorizada documentada · '+fmt(s.from):'',...Object.entries(s.test).map(([k,v])=>[tests[k],v.phase,v.value,v.mm!==undefined&&v.mm!==''?v.mm+' mm':'',v.interpret,v.review].filter(Boolean).join(' · ')),'Preventiva · '+s.mp.stage+' · '+s.mp.value,s.mp.dispute==='Sí'?'Discrepancia · '+s.mp.resolution:'',...['valid','disp','first'].map((k,i)=>['Validación FH','Dispensación','Primera administración'][i]+' · '+(x[k]||'Sin dato')+(x[k+'Date']?' · '+fmt(x[k+'Date']):'')),x.training?'Educación · '+[x.training,x.practice,x.autonomy,x.next].filter(Boolean).join(' · '):'',requestedReview()?'Valoración solicitada en el borrador · '+s.team+' · '+s.question:'',bio()?'Comunicación con FH · '+(f.state||'Sin registrar')+(f.subject?' · '+f.subject:''):'Sin solicitud médica vinculada',s.notes].filter(Boolean)
 let lines=t.map(v=>[v.asunto,v.motivo,v.action,'Seguimiento de '+v.responsable,v.date?fmt(v.date):'Sin fecha',v.accepted==='Pendiente'?'Aceptación pendiente de '+v.owner:''].filter(Boolean).join(' · '))
 preview=['DEMO · '+fmt(day)+' · '+s.time,title,...facts,'Tareas abiertas',...lines].join('\n')
 openModal(q?'Gestión de identificación':'Resumen para Reuma y Farmacia',(err.length?strip('Vista previa incompleta. Revisa los pendientes antes de copiar.','warn'):'')+'<b>'+e(title)+'</b><h3>Tareas abiertas · '+t.length+'</h3>'+lines.map(l=>'<p class="report">'+e(l)+'</p>').join('')+(q?'':'<h3>Hechos y actuaciones</h3>'+facts.map(l=>'<p>'+e(l)+'</p>').join(''))+strip('Una fila de prueba por gestión. No pegar en la plantilla v12. No se envían mensajes ni se autoriza el inicio.')+(!err.length?'<details><summary>Nota y columnas del ejemplo</summary>'+act('headers','Copiar cabeceras','secundario')+'<pre>'+e(preview)+'</pre><pre>'+e(JSON.stringify(Object.fromEntries(Object.entries(rowData()).map(([k,x])=>[k,k.endsWith('_JSON')?JSON.parse(x):x])),null,2))+'</pre></details>':''),err.length?act('check','Revisar pendientes','principal'):act('note','Copiar nota','secundario')+act('excel','Copiar fila de prueba','principal'))
}
function mapping(){
 if(conflict())return
 let now=columns(s),isSource=[0,4].includes(id)
 openModal('Correspondencia con REUMATOLOGÍA · v12',strip('El libro conserva sus fórmulas. Q y T son valores de la lectura anterior. R es el primer OK histórico. El borrador no recalcula ninguno de ellos.')+'<table class="mapping"><thead><tr><th>Origen</th><th>Campo</th><th>'+(isSource?'Lectura simulada':'Situación inicial')+'</th><th>Esta gestión</th></tr></thead><tbody>'+names.map((l,i)=>'<tr><td>'+String.fromCharCode(i+65)+'</td><td>'+l+'</td><td>'+([16,19].includes(i)&&!isSource?'Sin lectura':show(before[i]))+'</td><td>'+([16,19].includes(i)?'Solo Excel':i===17?'Histórico':show(now[i]))+'</td></tr>').join('')+'</tbody></table><p>El detalle de pruebas, citas, tareas, técnica y primera administración se conserva en una fila de prueba independiente. La maqueta no lee ni modifica libros reales.</p>',act('close','Volver','principal'))
}
function compare(){
 if(conflict())return
 openModal('Historial de esta solicitud','<b>'+ref()+' · '+p[0]+'</b>'+strip('Primer OK · '+(s.firstOK?fmt(s.firstOK):'No consta')+' · '+(s.reopen||'Sin reapertura registrada'))+(history.length?history.map(h=>'<p class="report">'+e(h.campo)+' · '+e(h.antes||'Sin dato')+' → '+e(h.despues||'Sin dato')+'</p>').join(''):'<p>No se han modificado los datos de partida de esta sesión.</p>')+'<p class="muted">Solo cambios del ejemplo actual. No sustituye a un registro de auditoría.</p>',act('close','Volver','principal'))
}

function guide(){
 openModal('ENF-03.4 · Circuitos y decisiones de diseño',`<p>Elige un circuito en el menú lateral. «Completar ejemplo» muestra una actuación ya documentada. Cada módulo conserva su propio caso de prueba hasta recargar la página. Cambiar de módulo no transfiere pacientes ni crea registros.</p>
 <h3>Cáceres · vigilancia por solicitud</h3><p>El informe PROMueve aporta el modelo de segunda comprobación con Enfermería y Farmacia. La hoja REUMATOLOGÍA v12 aporta las 22 columnas de referencia. No se ha confirmado qué versión usa a diario cada unidad. Las lecturas de esta maqueta son ficticias.</p>
 <p>La inclusión, la solicitud médica, el primer OK, la fecha autorizada, la validación, la dispensación y el inicio real son hechos distintos. El primer motivo del Excel puede coexistir con otras tareas. Un nuevo dato tras el primer OK abre una revisión del ejemplo y conserva los datos anteriores.</p>
 <h3>Mérida · evitar revisiones incompletas</h3><p>Las sesiones describen analítica e IGRA, Mantoux con Enfermería u Hospital de Día y peticiones de Preventiva sin cita. Se separan aplicación, lectura y repetición. Las fechas se documentan sin imponer plazos. El inicio permite registrar formación tras la dispensación y coordinar citas.</p>
 <h3>Badajoz · extracción y coordinación</h3><p>La extracción general puede constar sin QuantiFERON. El caso mantiene ambos estados. Reuma y FH pueden aportar datos distintos sobre las vacunas. Queda una tarea de conciliación hasta documentar el criterio. La formación se puede derivar a Hospital de Día o Atención Primaria.</p>
 <h3>Alcance de prueba</h3><p>Propuesta ENF-02 · A03, parte de A04, A05 y educación vinculada de A06. Se reutilizan cabecera, controles, estilos y entrega de ReumaNEXus. El borrador mantiene los pendientes de una solicitud, sin bandeja global. La fila propia de Enfermería incorpora los detalles por bloque y las tareas. No es una fila compatible con la plantilla asistencial.</p>
 <p>Fuentes de diseño · manual de práctica avanzada, informe PROMueve de Cáceres, plantilla v12, actas de Mérida y Badajoz y referencia de Reuma bcccb395. Los ejemplos no fijan competencias ni protocolos. Faltan validación local, interconexión, persistencia y pruebas clínicas.</p>`,act('close','Volver','principal'))
}
function fill(){
 init(id);s.match=id===6?'Dudosa':'Comprobadas';s.checks={action:'Revisión documental',review:'Queda pendiente'};s.decision='En vigilancia'
 if(bio())s.handoff={state:'Sin preparar'}
 if(id===1){s.checks.action='Reclamación de informe';s.mp.stage='Solicitada'}
 if(id===2){s.decision='Seguimiento y valoración';s.team=teams[1];s.question='Criterio vacunal';s.handoff={state:'Preparado',subject:'Aclaración vacunal'}}
 if(id===3){s.start={...s.start,training:'Inicial',recipient:'Paciente',method:'Explicación y práctica',material:'Material de práctica',topics:['Administración','Conservación','Vías de contacto'],understand:'Necesita apoyo',device:'Pluma',demo:'Sí',practice:'Con dificultad',learner:'Paciente',simulation:'Dispositivo de entrenamiento',autonomy:'Precisa ayuda',difficulty:'Manipulación',reinforce:'Sí',next:'Observar práctica',booking:'Citas agrupadas',route:teams[0],visit:'2027-01-05'};s.checks={action:'Sin intervención en pruebas',review:'No revisado hoy'}}
 if(id===4){s.test.lab={...s.test.lab,emission:day,report:'INF-014-lab-2',value:values.lab[3],review:'Pendiente'};delete s.test.lab.who;delete s.test.lab.when;s.reopen='Nuevo informe';s.handoff={state:'Enviado',subject:'Reapertura tras nuevo dato',sent:day,channel:'Sistema corporativo'};s.decision='Seguimiento y valoración';s.team=teams[1];s.question='Resultados';s.checks.review='Requiere revisión médica';history.push({campo:'Analítica',antes:'OK',despues:values.lab[3]})}
 for(let k of Object.keys(tasks())){
 let a={igra:id===2?2:0,mp:id===0?2:1,mant:3,dispute:4,cart:4,fh:6,first:8,reinforce:7,identity:9,reopen:6,lab:4}[k]??2
 s.tasks[k]={action:actions[a],owner:k==='mp'?teams[2]:teams[0],date:id===3?'2027-01-05':k==='mant'?'2026-12-29':day,accepted:'Pendiente'}
 if(id===1&&k==='igra')Object.assign(s.tasks[k],{accepted:'Aceptada',proof:'Registro del servicio',acceptedAt:day})
 }
 dirty=true;render();$('notice').textContent='Ejemplo completado. Revisa las tareas y la entrega antes de copiar.'
}
function tidy(k){
 for(let [i,t] of Object.entries(s.test)){
 if(isMant(i)){
 if(t.phase!==reading[2])for(let f of ['actual','interpret','mm','review'])delete t[f]
 if([reading[0],reading[5]].includes(t.phase))for(let f of ['applied','planned','place'])delete t[f]
 }else{
 if(t.phase!=='Con cita')delete t.appointment
 if(!normal(t)){for(let f of ['emission','report','review'])delete t[f];if(t.phase!==phases[4])delete t.performed
 if(i!=='rx')t.value=np(t)?'NO PRECISA':i==='lab'&&t.phase==='Solicitada'?'SOLICITADA':'PENDIENTE';else delete t.value}
 if(normal(t)&&t.value==='NO PRECISA')delete t.value
 if([phases[0],phases[1],phases[6]].includes(t.phase)){delete t.requested;delete t.place}
 }
 if(t.review!=='Revisado'){delete t.who;delete t.when}
 }
 let m=s.mp,x=s.start,f=s.handoff
 if(m.dispute!=='Sí')for(let j of ['a','b','resolution'])delete m[j]
 if(m.resolution!=='Criterio documentado')for(let j of ['resolved','resolvedAt','resolvedBy'])delete m[j]
 if(m.zoster!=='Sí'){delete m.dose;delete m.date}
 if(m.stage!=='Informe disponible')delete m.report
 if(['Por comprobar','Solicitada','No precisa'].includes(m.stage))delete m.appointment
 if(['Por comprobar','No precisa'].includes(m.stage))delete m.requested
 if(k==='from'&&!s.from)delete s.fromSource
 if(!requestedReview()){delete s.team;delete s.question}
 for(let a of ['valid','disp','first'])if(x[a]!=='Confirmada'){delete x[a+'Date'];delete x[a+'Source']}
 if(x.first!=='Confirmada'){delete x.confirmed;delete x.by;delete x.site}
 if(!['Pendiente','No realizada'].includes(x.first))delete x.reason
 if(x.training!=='Derivada'){delete x.team;delete x.appointment}
 if(!['Inicial','Refuerzo'].includes(x.training))for(let j of ['recipient','method','material','topics','understand','device','demo','practice','reinforce'])delete x[j]
 if(!['Con dificultad','Sin dificultad'].includes(x.practice))for(let j of ['learner','simulation','autonomy'])delete x[j]
 if(x.practice!=='Con dificultad'&&x.autonomy!=='Precisa ayuda')delete x.difficulty
 if(x.reinforce!=='Sí')delete x.next
 if(f.state!=='Con respuesta')delete f.answer
 if(!['Recepción confirmada','Con respuesta'].includes(f.state))delete f.received
 if(!['Enviado','Recepción confirmada','Con respuesta'].includes(f.state)){delete f.sent;delete f.channel}
 if(!f.state||['Sin preparar','No procede'].includes(f.state))delete f.subject
 for(let t of Object.values(s.tasks))if(t.accepted!=='Aceptada'){delete t.acceptedAt;delete t.proof}
}
function change(k,v,b,repaint=true){
 let old=get(k);if(old===v)return
 let oldTasks=tasks()
 if(k.startsWith('test.')){
 let [,i,f]=k.split('.'),t=s.test[i]
 if(t&&['value','report','emission','mm','interpret','actual'].includes(f)&&t.review==='Revisado'){
 t.review='Pendiente';delete t.who;delete t.when
 $('notice').textContent='El resultado ha cambiado. Se conserva la revisión anterior en el original y se solicita comprobar el nuevo dato.'
 }
 }
 if(k==='match'&&v==='Dudosa')$('notice').textContent='Identificación dudosa. Se bloquea la exportación de datos clínicos.'
 else if(k==='match')$('notice').textContent=''

 if(k.startsWith('tasks.'))s.tasks[k.split('.')[1]]??={}
 if(k.endsWith('.owner')){let t=s.tasks[k.split('.')[1]];t.accepted='Pendiente'}
 if(k.startsWith('test.')||k.startsWith('mp.')||k.startsWith('start.')||k==='from'||k==='fromSource'){
 history.push({campo:k,antes:old||'',despues:v})
 if(s.firstOK&&!s.reopen&&!k.startsWith('start.'))s.reopen='Nueva información pendiente'
 }
 set(k,v);dirty=true;tidy(k)
 const newTasks=tasks()
 if(!conflict()&&k!=='match')for(let [z,t] of Object.entries(oldTasks)){
 if(s.tasks[z]&&(!newTasks[z]||newTasks[z][1]!==t[1])){
 history.push({campo:'Tarea anterior · '+t[0],antes:JSON.stringify(s.tasks[z]),despues:newTasks[z]?'Revisar el nuevo motivo':'Ya no figura como pendiente'})
 delete s.tasks[z]
 }
 }

 if(repaint)render(b);else update()
}
const sure=()=>!dirty||confirm('Se descartará el borrador de este circuito. ¿Continuar?')
function step(n){active=n;render();$('workspace').scrollIntoView()}
document.addEventListener('click',ev=>{
 let b=ev.target.closest('button[data-do]');if(!b)return
 let [cmd,k,v]=b.dataset.do.split(':')
 switch(cmd){
 case 'educar':if(id===3&&s.match==='Comprobadas')parent.abrir(0,window.fuente());break;case 'top':scrollTo(0,0);break
 case 'reset':if(sure())init(id);break
 case 'fold':expanded=!expanded;fold();break
 case 'fill':if(sure())fill();break
 case 'open':opened=opened===k?'':k;render(b);break
 case 'step':step(+k);break
 case 'pick':change(k,v,b);break
 case 'multi':{let a=get(k)||[];change(k,a.includes(v)?a.filter(t=>t!==v):[...a,v],b);break}
 case 'add':openModal('Añadir un requisito','<p>Utiliza la indicación documentada del caso. Las pruebas disponibles no son un protocolo único.</p>'+(Object.keys(tests).filter(a=>!s.test[a]&&possible(a)).map(a=>act('include:'+a,tests[a],'secundario')).join('')||'Todos los requisitos disponibles están incluidos.'));break
 case 'include':$('dlg').close();opened=k;change('test.'+k,{phase:isMant(k)?reading[0]:phases[0],source:'Sin documento'},b);document.querySelector('[data-do="open:'+k+'"]').scrollIntoView({block:'center'});break
 case 'drop':if(k==='mant'&&s.test.rep){openModal('Hay una repetición vinculada','Retira primero la repetición.');break}if(confirm('¿Retirar este requisito añadido y sus datos?')){delete s.test[k];delete s.tasks[k];dirty=true;opened='';render()}break
 case 'reopen':change('reopen','Nueva información pendiente',b);break
 case 'extra':change('extra',s.extra?'':'Verificar transporte',b);break
 case 'review':review();break
 case 'check':check();break
 case 'jump':$('dlg').close();if(+k===-1)scrollTo(0,0);else step(+k);break
 case 'excel':copy();break
 case 'headers':copy('headers');break
 case 'note':copy(true);break
 case 'v12':mapping();break
 case 'about':case 'centres':guide();break
 case 'compare':compare();break
 case 'close':$('dlg').close();break
 }
})
document.addEventListener('change',ev=>{
 let b=ev.target,k=b.dataset.key
 if(b.id==='case'){if(sure())init(+b.value);else b.value=id;return}
 if(k)change(k,b.value,b,!['date','time','number'].includes(b.type)||k.startsWith('test.')&&['mm','actual','emission'].includes(k.split('.')[2]))
})
$('case').innerHTML=cases.map((x,j)=>option(String(j),x[0]+' · '+x[1],'')).join('');$('iconuser').innerHTML=icon('user');init(0)
window.fuente=()=>id===3&&s.match==='Comprobadas'?JSON.stringify({cip:'DEMO-046',ref:p[5],start:s.start,day,time:s.time,channel:s.channel}):null
