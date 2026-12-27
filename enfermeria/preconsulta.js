const moduloEnf = 1;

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
const patients=[
['AR · Preconsulta','Badajoz','D-014','ar','1984-05-22','Mujer','2026-03-16','Tratamiento A · registrado por Reuma','09:50','Reuma solicita RAPID3 y constantes antes de la revisión de las 10:00.','A01',['pro','vital'],'Presencial','Reuma','RAPID3'],
['APs · Inicio y técnica','Badajoz','SOL-025','aps','1972-09-11','Hombre','','Inicio pendiente de confirmar','11:20','FH confirma la dispensación. Se ha solicitado educación y entrenamiento con dispositivo de práctica.','A05',['edu','tec','start'],'Presencial','Reuma','RAPID3'],
['EspAax · Vigilancia','Mérida','SOL-032','espa','1995-01-08','Mujer','','Sin inicio documentado','12:00','Estudio previo. Verificar por separado el resultado de IGRA y la cita de Preventiva.','A03',['igra','mp'],'Revisión documental','Enfermería','BASFI'],
['LES · Seguimiento','Mérida','REV-046','les','1981-12-01','Mujer','2026-02-14','Tratamiento B · registrado por Reuma','13:25','Revisión acordada de la evolución y del uso del tratamiento según el plan de Reuma.','A02',['evo','uso'],'Teléfono','Enfermería','EVA LES'],
['Sjögren · Demanda','Cáceres','DEM-058','sjogren','1978-04-04','Mujer','','No consta en la lectura de ejemplo','14:10','Devolver una llamada sobre sequedad. Si no hay respuesta, registrar solo el intento y la siguiente gestión.','A10',['call'],'Teléfono','Paciente','ESSPRI']];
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
const day='2026-12-28', dateES=x=>x?.split('-').reverse().join('/')||'—', fmt=n=>Number(n).toLocaleString('es-ES',{maximumFractionDigits:3}), present=x=>x!==''&&x!=null;
const paths=[
['AR','Artritis reumatoide','10:00',['RAPID3','HAQ-DI','Constantes'],['EVA'],'Comprueba cómo quedan dolor y global en el informe sin volver a preguntarlos.'],
['APs','Artritis psoriásica','11:45',['PsAID-12','EVA'],['HAQ-DI','RAPID3'],'Transcribe el cuestionario en papel y registra las escalas solicitadas por separado.'],
['EspAax','Espondiloartritis axial','12:20',['BASDAI','BASFI'],['EVA'],'Registra por separado actividad y función. La última pregunta de BASDAI se introduce en horas.'],
['LES','Lupus eritematoso sistémico','13:40',['EVA LES','Impacto cotidiano'],['LupusQoL'],'Recoge los síntomas y cómo afectan a la vida diaria. Puedes referenciar un informe externo.'],
['Sjögren','Síndrome de Sjögren','14:30',['ESSPRI','Sequedad'],['EVA Sjögren'],'Ya hay un ESSPRI de hoy. Comprueba su procedencia y decide si sirve para esta consulta.']
];
const explain={
 'RAPID3':['Función, dolor y valoración global','MDHAQ · 10 actividades y 2 escalas','Última semana · según las preguntas de la versión de origen','Elige la dificultad en cada actividad. Las dos escalas finales se muestran también por separado en Reuma.'],
 'HAQ-DI':['Discapacidad funcional','HAQ-DI · 8 categorías de Reuma','Última semana','Transcribe el valor máximo de cada categoría del impreso. Indica si usa ayudas o asistencia en esa categoría. No deduzcas la respuesta del MDHAQ.'],
 'PsAID-12':['Impacto de la artritis psoriásica','PsAID-12 · ES · ponderación EULAR','Última semana','Usa el impreso original. Introduce los 12 valores enteros de 0 a 10 en el mismo orden. Las etiquetas solo sirven para transcribirlos.'],
 BASDAI:['Actividad percibida','BASDAI · 6 respuestas','Última semana','Introduce P1 a P5 de 0 a 10. En P6 registra las horas originales, de 0 a 24. Reuma limita a dos horas la conversión para el cálculo.'],
 BASFI:['Capacidad funcional','BASFI · 10 respuestas','Última semana','Registra cada respuesta entre 0 y 10, de fácil a imposible.'],
 ESSPRI:['Síntomas percibidos','ESSPRI · 3 respuestas','Últimas dos semanas','Utiliza la respuesta de sequedad general del paciente. La sequedad oral y ocular se recogen por separado.'],
 Sequedad:['Sequedad oral y ocular','Escalas de Reuma por localización','Hoy','Registra cada localización por separado. De 0, sin sequedad, a 10, máxima sequedad.'],
 'Impacto cotidiano':['Impacto en la vida diaria','Pregunta local · sin puntuación','Última semana','Pregunta al paciente en qué medida le han afectado los síntomas.'],
 LupusQoL:['Calidad de vida','LupusQoL · referencia externa','Según el informe original','Identifica únicamente el informe de ejemplo. Los resultados se consultan en el original.'],
 Constantes:['Presión arterial y pulso','Medición de Enfermería · I06','Durante la preconsulta','Registra las cifras observadas. Se conservan fuera de los resultados comunicados por el paciente.']
};
for(let k of ['EVA','EVA LES','EVA Sjögren'])explain[k]=['Escalas del paciente',k+' · Reuma','Hoy','Usa las escalas originales de 0 a 10. En dolor y fatiga, de ausencia a máxima intensidad. En la valoración global, de mejor a peor estado.'];
const ps=['Dolor','Fatiga','Piel','Trabajo y ocio','Función','Malestar','Sueño','Afrontamiento','Ansiedad','Vergüenza','Vida social','Depresión'];
pros['PsAID-12']=[ps.map((_,j)=>'psaid'+(j+1)),ps.map((l,j)=>'<label class="nx-campo"><span class="nx-campo__etiqueta">'+(j+1)+'. '+l+'</span><input class="nx-campo__control" type="number" min="0" max="10" step="1" id="psaid'+(j+1)+'"></label>').join('')];
pros.Constantes=[['pas','pad','fc'],''];pros.LupusQoL=[['informe'],''];pros['Impacto cotidiano']=[['impacto'],''];
const labels={evaDolor:'Dolor',evaGlobal:'Global',evaDolorLes:'Dolor',evaFatigaLes:'Fatiga',evaGlobalLes:'Global',evaFatigaSjogren:'Fatiga',evaDolorSjogren:'Dolor',evaGlobalSjogren:'Global',evaSequedadOral:'Oral',evaSequedadOcular:'Ocular',esspriSequedad:'Sequedad',esspriFatiga:'Fatiga',esspriDolor:'Dolor',pas:'Sistólica',pad:'Diastólica',fc:'Pulso',informe:'Informe',impacto:'Impacto'};
const previous={RAPID3:'9,7 / 30','HAQ-DI':'1,125 / 3','PsAID-12':'5,2 / 10',BASDAI:'4,8 / 10',BASFI:'3,2 / 10',ESSPRI:'6 / 10'};
const forms=['Paciente sin ayuda','Con ayuda de lectura','Transcripción del impreso'],reasons=['El paciente declina','No hay tiempo','Dificultad de comprensión','Barrera de idioma','Falta el impreso o informe','Respuesta pendiente','No procede según Reuma','Imposible medir'];
const situation=['Atendido','No acude','Sin cita de Enfermería','Reprogramar'], resolutions=['Resuelto por Enfermería','En seguimiento por Enfermería','Requiere valoración','Seguimiento y valoración'];
let id,p,r,s,active,dirty,preview,expanded=false;
const keys=()=>Object.keys(s.tests),fields=k=>[...(k==='RAPID3'?Q.mdhaq.ids:[]),...pros[k][0]],inVisit=()=>s.situacion===situation[0],isScale=k=>k.startsWith('EVA')||k==='Sequedad',linked=()=>s.tests.ESSPRI?.ref, path=(k,v)=>'tests.'+k+'.'+v;
function fresh(k){return {origen:r[3].includes(k)?'Encargo de Reuma':'Añadido por Enfermería',modo:k==='Constantes'?'Medición directa':k==='LupusQoL'?'Documento externo':'',periodo:explain[k][2],formato:isScale(k)?'':undefined,items:{},invalid:{},motivo:''}}
function init(n){window.registroClave=parent.clave();
 id=n;p=patients[id];r=paths[id];active=r[3][0];s={fecha:day,hora:p[8],canal:'Presencial',situacion:'Atendido',identidad:'',tests:{},salida:'',accion:'',cuando:'',motivoMedico:''}
 for(let k of r[3])s.tests[k]=fresh(k)
 dirty=expanded=false;$('case').value=id;$('notice').textContent='';
 const vals={idPaciente:'DEMO-'+p[2].split('-')[1],nombrePaciente:'Paciente de prueba '+(id+1),fechaVisita:day,sexoPaciente:p[5],fechaNacimiento:p[4],fechaInicioTratamiento:p[6],tratamientoActual:p[7],diagnosticoPrimario:p[3],diagnosticoSecundario:'No consta en el ejemplo'}
 Object.entries(vals).forEach(([k,v])=>$(k).value=v)
 $('fechaVisita').readOnly=true;$('dx').textContent=r[0];$('brief').innerHTML='<b>'+p[1]+' · '+dateES(day)+'</b><br>'+r[5]
 $('ptitle').textContent=vals.idPaciente+' · '+r[1]
 $('compact').innerHTML='Derivación de Reuma <b>'+p[2]+'</b> · '+p[1]+' · '+dateES(day)
 $('order').innerHTML='<span class="times">'+icon('clock')+' Enfermería <b>'+p[8]+'</b> '+icon('arrow')+' Reuma <b>'+r[2]+'</b></span><span>Solicitado · <b>'+r[3].join(' · ')+'</b></span>'
 fold();render();window.scrollTo(0,0)
}
function fold(){$('cab').hidden=!expanded;$('compact').hidden=expanded;$('fold').textContent=expanded?'Contraer datos':'Ver ficha de Reuma';$('fold').setAttribute('aria-expanded',expanded)}
function calc(k){
 const t=s.tests[k],ids=fields(k),d=t.items,invalid=ids.filter(i=>t.invalid[i]),answered=ids.filter(i=>present(d[i])&&!t.invalid[i]),missing=ids.filter(i=>!answered.includes(i)),n=answered.length,N=ids.length,full=n===N;
 let total=null,detail='',base=null,denom=10;
 const parts=ids.filter(i=>labels[i]&&answered.includes(i)).map(i=>labels[i]+' '+(isNaN(d[i])?d[i]:fmt(d[i])+(k==='Constantes'?(i==='fc'?' lpm':' mmHg'):'/10'))).join(' · ');
 if(!invalid.length){
 if(k==='HAQ-DI'){
 const cat=ids.filter(i=>i.startsWith('haqCategoria')),a={...d};denom=3;
 let pairs=0,loose=false;
 cat.forEach((c,j)=>{let h='haqAyuda'+(j+1);if(present(d[c])!==present(d[h]))loose=true;else if(present(d[c]))pairs++;a[h]=d[h]==='1'})
 if(!loose&&pairs>=6)total=calcularHAQ(a)
 detail=pairs+' de 8 categorías con ayuda indicada'+(loose?' · Falta completar algún par':'')
 }else if(k==='RAPID3'&&full){
 base=Q.mdhaq.fnRaw(Q.mdhaq.items.map(o=>({item:o.item,score:d['mdhaq'+o.item.toUpperCase()]})))
 let z=calcularRAPID3({...d,fnRaw:base});total=z.total;denom=30;detail='Función '+fmt(z.funcion)+'/10 · '+parts
 }else if(k==='PsAID-12'&&full)total=ids.reduce((a,i,j)=>a+Number(d[i])*[3,2,2,2,2,2,2,1,1,1,1,1][j],0)/20
 else if(full&&['BASDAI','BASFI','ESSPRI'].includes(k))total=({BASDAI:calcularBASDAI,BASFI:calcularBASFI,ESSPRI:calcularESSPRI})[k](d)
 if(!detail)detail=k==='BASDAI'&&present(d.basdaiP6)?'Duración registrada · '+fmt(d.basdaiP6)+' h':parts
 }
 const value=present(total)?Number(total):null;
 const state=invalid.length?'Revisar':t.ref?'Vinculado':full?'Completo':n?'Parcial':t.motivo?'No realizado':'Pendiente'
 const score=value!=null?fmt(value)+' / '+denom:invalid.length?'Dato no válido':previous[k]?'Sin puntuación':full?'Registrado':n?'Registro parcial':'Sin respuestas';
 return {n,N,full,invalid,missing,state,score,value,base,detail}
}

const jump=k=>'<button class="nx-shell__enlace" data-do="go:'+k[0]+'">'+icon(k[2])+e(k[1])+'</button>'
function context(){
 return '<section id="contacto" class="pane"><div class="row spread"><h2 class="seccion-titulo">Preconsulta</h2><span class="muted">A01 · Antes de la visita médica</span></div><div class="grid contact">'+sel('situacion','Situación',situation,'')+(inVisit()?sel('canal','Canal',['Presencial','Teléfono','Videollamada'],''):'')+input('hora',inVisit()?'Hora de inicio':'Hora de registro','time')+sel('identidad',inVisit()?'Identidad del paciente':'Ficha de la cita',['Comprobada','Dudosa','Sin comprobar'])+'</div><div id="timing"></div></section>'
}
function picker(){
 const extra=r[4].filter(k=>!keys().includes(k));
 return '<section id="registro" class="pane"><div class="row spread"><h2 class="seccion-titulo">Recogida de datos</h2>'+(extra.length?act('add',icon('add')+'Añadir escala','secundario'):'')+'</div><div class="tabs">'+keys().map((k,j)=>'<button data-do="tab:'+k+'" aria-pressed="'+(k===active)+'"><span class="index">'+(j+1)+'</span><span>'+k+'<small id="tab'+j+'"></small></span></button>').join('')+'</div>'+panel()+'</section>'
}
function panel(){
 const k=active,t=s.tests[k],a=explain[k],sk=v=>path(k,v),it=v=>sk('items.'+v)
 let h='<div class="row spread"><h3>'+a[0]+'</h3><div class="row"><small>'+t.origen+'</small>'+(!r[3].includes(k)?act('remove','Quitar'):'')+'</div></div>'
 if(k==='ESSPRI')h+=t.ref?strip('Vinculado a PRO-058 · 08:40 · Respuestas del paciente en modo de lectura. '+act('unlink','Desvincular')):strip((t.repetir?'Repetición confirmada · '+t.repetir+'. ':'Ya consta un ESSPRI de hoy a las 08:40. ')+act('history','Revisar antes de repetir','secundario'))
 h+='<div class="summary"><div><small>'+k+' · <span id="counter"></span></small><strong id="score" aria-live="polite"></strong><span id="detail"></span></div>'+(previous[k]?'<div><small>Anterior · 21/09/2026</small><b>'+previous[k]+'</b></div>':'')+'</div>'
 h+='<div class="row spread mt"><b class="label">'+a[1]+'</b><small>'+(!isScale(k)?a[2]:'Valores independientes')+'</small></div>'
 if(!t.ref){
 let menu=(k==='PsAID-12'||k==='HAQ-DI')?['Transcripción del impreso','Transcripción digital']:forms
 h+='<div class="grid meta">'+(!['Constantes','LupusQoL'].includes(k)?sel(sk('modo'),'Cómo se recogió',menu)+input(sk('horaRespuesta'),'Hora de respuesta · si consta','time'):k==='Constantes'?input(sk('horaRespuesta'),'Hora de la toma · si consta','time'):'')+(isScale(k)?sel(sk('formato'),'Escala original',['EVA de 0 a 10','Numérica de 0 a 10'])+sel(sk('periodo'),'Periodo',['Hoy','Última semana','Últimas dos semanas'],''):'')+'</div>'
 }
 h+='<p class="muted mt">'+a[3]+'</p>'
 if(k==='Constantes')h+='<div class="grid mt">'+['Sistólica · mmHg','Diastólica · mmHg','Pulso · lpm'].map((l,i)=>input(it(fields(k)[i]),l,'number','min="1" step="1" id="'+fields(k)[i]+'"')).join('')+'</div>'
 else if(k==='Impacto cotidiano')h+=group(it('impacto'),'Interferencia en las actividades habituales',['Ninguna','Leve','Moderada','Mucha','Impide realizarlas'])
 else if(k==='LupusQoL')h+=sel(it('informe'),'Documento comprobado',['LQ-DEMO-046 · ES · 28/12/2026'])
 else {
 if(k==='RAPID3')h+='<div class="muted mt" data-mdhaq-leyenda></div><div class="mdhaq-questions" data-mdhaq-reuma></div>'
 h+='<div class="'+(k==='HAQ-DI'?'haqwrap':'grid profields')+' mt">'+pros[k][1]+'</div>'
 }
 h+='<div id="validation" role="status"></div><div id="omission" class="mt">'+sel(sk('motivo'),'Si quedan respuestas en blanco, indica el motivo',reasons,'Pendiente de completar')+'</div>'
 const next=keys()[keys().indexOf(k)+1]
 return h+'<div class="row spread out"><span id="bottomScore"></span><div class="row">'+act('first','Ir al primer hueco')+(next?act('tab:'+next,'Siguiente · '+next+icon('arrow'),'secundario'):act('go:cierre','Preparar el cierre'+icon('arrow'),'secundario'))+'</div></div>'
}
function closing(){
 return '<section class="pane" id="cierre"><h2 class="seccion-titulo">Entrega a Reumatología</h2><div id="recap"></div>'+group('salida','Resultado común',resolutions)+targeted()+'<div class="grid mt">'+(medical()?sel('motivoMedico','Qué debe valorar Reuma',['Síntomas referidos','Cambio funcional','Dudas del paciente','Discrepancia de datos','Datos pendientes','Cita o circuito']):'')+(follow()?sel('accion','Próxima actuación de Enfermería',['Completar cuestionario','Revisar con el paciente','Coordinar nueva cita','Verificar informe','Repetir medición','Contactar con Reuma']):'')+(follow()||medical()?sel('cuando','Cuándo',['Antes de la visita de hoy','Durante la consulta médica','Al finalizar la consulta','Próximo contacto acordado','Al disponer del informe']):'')+'</div><div id="errors" role="alert"></div></section><p class="muted">ENF-03.2 · Ejercicio con datos ficticios. El contenido se pierde al recargar. La copia de prueba no actualiza la historia ni envía avisos.</p>'
}
const output=k=>s.tests[k].salida||s.salida, dispositions=()=>inVisit()?keys().map(output):[s.salida], medical=()=>dispositions().some(x=>resolutions.slice(2).includes(x)),follow=()=>dispositions().some(x=>[resolutions[1],resolutions[3]].includes(x));
const wants=k=>[resolutions[1],resolutions[3]].includes(output(k)),asks=k=>resolutions.slice(2).includes(output(k))
function targeted(){return inVisit()?'<details id="specific" '+(keys().some(k=>s.tests[k].salida)?'open':'')+'><summary>Ajustar el resultado de cada bloque</summary><div class="grid">'+keys().map(k=>sel(path(k,'salida'),k,resolutions,'Usar resultado común')).join('')+'</div><small>La actuación de Enfermería y la petición a Reuma solo se aplicarán a los bloques seleccionados para cada destino.</small></details>':''}
function render(anchor){
 const pos=anchor?.getBoundingClientRect().top,cmd=anchor?.dataset.do,focus=anchor?.dataset.key
 $('form').innerHTML=context()+(inVisit()?picker():strip('Se registrará solo la gestión de la cita y su continuidad. No se generarán respuestas ni una visita atendida.','warn'))+closing()
 if(s.situacion==='No acude'&&!s.salida){let bt=document.createElement('button');bt.id='atajo';bt.type='button';bt.className='nx-boton nx-boton--secundario';bt.textContent='Coordinar nueva cita · Seguimiento enfermero';bt.onclick=()=>{s.salida=resolutions[1];s.accion='Coordinar nueva cita';dirty=true;render()};$('form').querySelector('section').prepend(bt)}

 if(inVisit()){
 // Antes de customSelect, del borrador y de los manejadores de Reuma.
document.querySelectorAll('[data-mdhaq-reuma]').forEach(function (node) {
    globalThis.NexusCuestionarios.mdhaq.pintar(node, '');
});
['evaDolor', 'evaGlobal'].forEach(function (id) {
    globalThis.NexusCuestionarios.eva.configurar(document.getElementById(id));
});

 for(const k of fields(active))if($(k)){
 const x=$(k);x.dataset.key=path(active,'items.'+k);x.value=s.tests[active].items[k]??'';x.disabled=!!s.tests[active].ref;if(s.tests[active].invalid[k])x.setAttribute('aria-invalid','true')
 }
 }
 $('nav').innerHTML='<div class="nx-shell__seccion"><h2 class="nx-shell__titulo">En esta preconsulta</h2><div class="nx-shell__lista">'+[['head','Paciente y encargo','user'],['contacto','Preconsulta','clock'],...(inVisit()?[['registro','Recogida de datos','list']]:[]),['cierre','Entrega a Reuma','talk']].map(jump).join('')+'</div></div>'
 update()
 if(anchor){const el=cmd?[...document.querySelectorAll('[data-do]')].find(x=>x.dataset.do===cmd):document.querySelector('[data-key="'+focus+'"]');if(el){el.focus({preventScroll:true});window.scrollBy(0,el.getBoundingClientRect().top-pos)}}
}
function issues(){
 let out=[],add=(a,b)=>out.push([a,b])
 if(s.identidad!=='Comprobada')add('contacto','Comprueba '+(inVisit()?'la identidad del paciente.':'la ficha de la cita.'))
 if(!s.hora)add('contacto','Falta la hora de registro.')
 if(inVisit())for(let k of keys()){
 const t=s.tests[k],d=calc(k)
 if(s.tests.RAPID3&&s.tests.EVA&&k==='EVA'&&calc('EVA').n&&calc('RAPID3').n&&(!t.horaRespuesta||!s.tests.RAPID3.horaRespuesta||t.horaRespuesta===s.tests.RAPID3.horaRespuesta))add(k,'EVA y RAPID3 · Si son mediciones distintas, registra ambas horas. Si son la misma, quita el bloque añadido.')
 if(d.invalid.length)add(k,k+' · Corrige los valores fuera de escala.')
 else if(!d.full&&!t.motivo)add(k,k+' · Completa los datos o indica el motivo de la omisión.')

 if(d.n&&!t.modo)add(k,k+' · Indica cómo se recogió.')
 if(d.n&&isScale(k)&&!t.formato)add(k,k+' · Falta identificar el formato de la escala.')
 if(k==='ESSPRI'&&d.n&&!t.ref&&!t.repetir)add(k,'ESSPRI · Revisa el registro de hoy antes de repetirlo.')
 }
 if(dispositions().some(x=>!x))add('cierre','Indica un resultado común o decide por bloque.')
 if(!inVisit()&&s.salida===resolutions[0])add('cierre','El encargo sigue pendiente. Selecciona seguimiento o valoración.')
 if(inVisit())for(let k of keys())if(output(k)===resolutions[0]&&!calc(k).full&&s.tests[k].motivo!=='No procede según Reuma')add('cierre',k+' · Queda pendiente. Selecciona seguimiento o valoración en el cierre.')
 if(medical()&&!s.motivoMedico)add('cierre','Indica qué tiene que valorar Reuma.')
 if(follow()&&!s.accion)add('cierre','Selecciona la actuación de Enfermería.')
 if((medical()||follow())&&!s.cuando)add('cierre','Concreta el momento de la actuación.')
 if(s.cuando==='Antes de la visita de hoy'&&(follow()||medical())&&s.hora>=r[2])add('cierre','La hora prevista ya ha pasado. Revisa cuándo se hará la actuación.')
 return out
}
function line(k){
 const d=calc(k),t=s.tests[k]
 return [k,d.state,d.value!=null?d.score:'',d.detail,d.full?'':t.motivo,t.ref?'Registro '+t.ref+' · 08:40':t.repetir?'Repetición confirmada':'',d.n?t.modo:'',isScale(k)&&d.n?[t.formato,t.periodo].filter(Boolean).join(' · '):'',d.n&&t.horaRespuesta&&!t.ref?'Respondido a las '+t.horaRespuesta:'',output(k)].filter(Boolean).join(' · ')
}
function update(){
 const errs=issues()
 $('order').querySelector('.times b').textContent=s.situacion===situation[2]?'Sin cita':p[8]
 $('timing').innerHTML=s.hora>=r[2]&&inVisit()?strip('La hora de inicio coincide con la cita médica o es posterior. Comprueba el orden real de atención.','warn'):''
 if(inVisit()){
 const d=calc(active)
 keys().forEach((k,i)=>{const a=calc(k);$('tab'+i).textContent=a.state+' · '+a.n+'/'+a.N;$('tab'+i).parentElement.parentElement.classList.toggle('done',a.full&&!errs.some(z=>z[0]===k))})
 $('score').textContent=d.score;$('counter').textContent=d.n+' de '+d.N+' datos';$('detail').textContent=d.detail;$('bottomScore').textContent=active+' · '+d.score
 $('omission').hidden=d.full||!!d.invalid.length
 if(d.full){$('omission').querySelector('select').value='';s.tests[active].motivo=''}
 document.querySelector('[data-do="first"]').hidden=d.full
 $('validation').innerHTML=d.invalid.length?strip('Revisa los campos marcados. Respeta el intervalo y los decimales indicados.','warn'):''
 $('recap').innerHTML=keys().map(k=>'<button class="summaryline" data-do="tab:'+k+'">'+e(line(k))+icon('arrow')+'</button>').join('')
 }else $('recap').innerHTML=strip(s.situacion+' · Sigue pendiente el encargo de Reuma.')
 $('errors').innerHTML=errs.map(([k,t])=>act('jump:'+k,icon('arrow')+e(t))).join('')
 $('errors').hidden=!errs.length
 $('barText').innerHTML=errs.length?'<b>'+errs.length+(errs.length===1?' pendiente':' pendientes')+'</b> · '+(inVisit()?keys().filter(k=>calc(k).full).length+' de '+keys().length+' bloques completos':s.situacion):'<b class="ready">Registro listo para copiar</b> · '+overall()
}

function result(k){
 const t=s.tests[k],d=calc(k),a=explain[k]
 return {instrumento:k,version:a[1],origen:t.origen,estado:d.state,resultado:output(k),destino:'Reumatología',seguimiento:wants(k)?{responsable:'Enfermería',accion:s.accion,hito:s.cuando}:null,valoracion:asks(k)?{destino:'Reumatología',pregunta:s.motivoMedico,hito:s.cuando}:null,medicionId:d.n?(t.ref||p[2]+'-'+k+'-DEMO'):null,idioma:'es',respondente:d.n&&!['Constantes','LupusQoL'].includes(k)?'Paciente':null,modo:d.n?t.modo:null,periodo:d.n?t.periodo:null,formato:t.formato||null,ref:t.ref||null,repeticion:t.repetir||null,horaOrigen:t.ref?'08:40':d.n?t.horaRespuesta||null:null,fechaRegistro:s.fecha,horaInicioActo:s.hora,items:t.ref?null:Object.fromEntries(fields(k).map(i=>[i,d.missing.includes(i)?null:i.startsWith('haqAyuda')?t.items[i]==='1':isNaN(t.items[i])?t.items[i]:Number(t.items[i])])),faltan:d.missing,motivo:d.full?null:t.motivo||null,fnRaw:d.base,total:d.value,detalle:d.detail,algoritmo:previous[k]?(k==='PsAID-12'?'EULAR-12 · 12/12 · ENF-03.2':'Reuma bcccb395 · ENF-03.2'):null}
}
function overall(){const x=[...new Set(dispositions().filter(Boolean))];return x.length>1?'Resultado por bloque':x[0]||''}
function rowData(){
 let data={formulario:'ENF-03.2 DEMO',acto:inVisit()?'A01':'Gestión de cita',centro:p[1],paciente:$('idPaciente').value,diagnostico:p[3],encargo:p[2],fecha:s.fecha,citaEnf:s.situacion===situation[2]?'':p[8],citaReuma:r[2],hora:s.hora,autor:'ENF-DEMO-01',situacion:s.situacion,identidad:s.identidad,canal:inVisit()?s.canal:'',solicitado:r[3].join(' | '),salida:overall(),accion:follow()?s.accion:'',valoracion:medical()?s.motivoMedico:'',cuando:follow()||medical()?s.cuando:''}
 for(let k of Object.keys(explain)){
 const t=inVisit()&&s.tests[k]?result(k):null
 data[k+'_estado']=t?.estado||(!inVisit()&&r[3].includes(k)?'Pendiente':'')
 if(previous[k])data[k+'_total']=t?.total==null?'':fmt(t.total)
 for(const i of fields(k))data[k+'_'+i]=t?.items?.[i]==null?'':typeof t.items[i]==='number'?fmt(t.items[i]):t.items[i]?'Sí':'No'
 }
 data.detalle_JSON=JSON.stringify(inVisit()?keys().map(result):[])
 return data
}
function review(){
 if(s.identidad!=='Comprobada'){openModal('Comprueba la ficha del ejemplo','Confirma la identidad o la ficha de la cita antes de ver la entrega.',act('jump:contacto','Volver a la preconsulta','principal'));return}
 let err=issues(),ctx=[$('idPaciente').value,r[0],p[1],dateES(day),s.hora,s.situacion,'ENF-DEMO-01'].join(' · ')
 let lines=inVisit()?keys().map(line):['Encargo sin realizar · '+r[3].join(' · ')],out=[overall(),follow()?s.accion:'',medical()?s.motivoMedico:'',follow()||medical()?s.cuando:''].filter(Boolean).join(' · ')
 preview=['DEMO · Preconsulta de Enfermería',ctx,'Reuma · '+r[2]+' · '+p[2],...lines,out].join('\n')
 openModal('Qué recibe Reumatología',(err.length?strip('Vista previa incompleta. Quedan '+err.length+' puntos por revisar.','warn'):'')+'<b>'+e(ctx)+'</b><p>Cita médica de las '+r[2]+' · Encargo '+p[2]+'</p><h3>'+ (inVisit()?'Resultados del contacto':'Gestión de agenda')+'</h3>'+lines.map(x=>'<p class="report">'+e(x)+'</p>').join('')+'<h3>Continuidad</h3><p>'+e(out||'Por concretar')+'</p><small>Propuesta de entrega. No hay envío ni lectura confirmada.</small><details><summary>Nota de evolución</summary><pre>'+e(preview)+'</pre></details>'+(!err.length?'<details><summary>Fila de prueba · ver campos y respuestas</summary><pre>'+e(JSON.stringify({...rowData(),detalle_JSON:JSON.parse(rowData().detalle_JSON)},null,2))+'</pre>'+act('headers','Copiar cabeceras de prueba','secundario')+'</details>':''),err.length?act('check','Revisar pendientes','principal'):act('note','Copiar nota','secundario')+act('excel','Copiar fila para Excel','principal'))
}
function check(){openModal('Antes de copiar',issues().map(([k,t])=>act('jump:'+k,icon('arrow')+e(t))).join(''),act('close','Seguir registrando','secundario'))}
function guide(){
 openModal('Diseño y reutilización',`<p>ENF-03.2 · Maqueta para revisar la preconsulta con Enfermería y Reuma. Usa los cinco pacientes ficticios o carga sus respuestas de ejemplo.</p>
 <h3>Del encargo a la consulta</h3><p>El reumatólogo selecciona al paciente y solicita las mediciones. Las dos citas del ejemplo son del mismo día. El intervalo, los encargos y las horas son ilustrativos. La identidad debe comprobarse antes de la entrega. «Dudosa» impide copiar.</p>
 <p>Los campos vacíos quedan sin respuesta. El cero es una respuesta válida en las escalas. Si un bloque queda incompleto, selecciona el motivo común de las omisiones y asigna la continuidad. «Ajustar el resultado de cada bloque» permite dejar un único cuestionario en seguimiento. El resto conserva el resultado común. Las valoraciones y seguimientos son propuestas. No se envían a nadie.</p>
 <h3>Qué procede de Reuma</h3>
 <p>Rama promueve/nexus-v4 · bcccb395. Se reutilizan cabecera, estilos, controles e identificadores de Seguimiento, el componente MDHAQ de NexusCuestionarios y cinco funciones de scoreCalculators. ENF-03.1 aporta la estructura de contacto y entrega.</p>
 <ul><li><b>AR.</b> RAPID3 comparte sus dos escalas con la lectura de Reuma. El MDHAQ conserva diez respuestas y la conversión de función de Reuma. HAQ-DI transcribe ocho categorías, sin reconstruir los veinte ítems. Se hacen explícitos el sí y el no de la ayuda. El cálculo requiere al menos seis pares completos y ningún par a medias. Si faltan categorías, sigue figurando como parcial.</li>
 <li><b>APs.</b> PsAID-12 se incorpora como prueba de transcripción. Pesos 3, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1. Suma ponderada dividida por 20. Por prudencia la maqueta exige las doce respuestas y no imputa valores. El cálculo debe verificarse antes de uso asistencial.</li>
 <li><b>EspAax.</b> BASDAI y BASFI conservan campos y fórmulas distintos. P6 se almacena en horas. No se calcula ASDAS a partir de estos resultados.</li>
 <li><b>LES.</b> Tres escalas originales, una pregunta local de impacto sin puntuación y la posibilidad de referenciar un informe de LupusQoL. No se incorpora su cuestionario ni una suma.</li>
 <li><b>Sjögren.</b> ESSPRI y escalas específicas de Reuma. La simulación permite revisar y vincular el registro original o justificar otra recogida. Una referencia no genera una segunda serie de ítems.</li></ul>
 <p>El histórico es ficticio y se muestra por separado. No se infieren brotes, decisiones terapéuticas ni índices clínicos como DAS28, DAPSA, SLEDAI o ESSDAI.</p>
 <h3>Una fila por contacto</h3><p>«Copiar fila para Excel» prepara una fila con columnas fijas y detalle JSON. Para ensayarlo usa una hoja vacía. Las cabeceras están en Vista de Reuma, dentro de la fila de prueba. Este formato es provisional. Sin lectura de libros reales, guardado local ni sincronización. Cambiar de caso o recargar descarta los datos.</p>
 <h3>Pendiente de validación</h3><p>Confirmar por centro los encargos, periodos, unidades, anclajes, versiones, permisos y reglas para datos incompletos. No utilizar con pacientes. Los campos abreviados de transcripción requieren el instrumento original.</p>
 <p>Referencias de diseño · ENF-02, manual de práctica avanzada, sección 6 y anexo 3. <a target="_blank" rel="noopener noreferrer" href="https://www.ser.es/wp-content/uploads/2015/03/psaid12-pdf-psaid12_es.pdf">PsAID-12 en castellano</a> · <a target="_blank" rel="noopener noreferrer" href="https://www.frontiersin.org/api/v4/articles/1385842/file/Data_Sheet_2.PDF/1385842_supplementary-materials_datasheets_2_pdf/1">Ponderación de PsAID-12</a> · <a target="_blank" rel="noopener noreferrer" href="https://www.nvr.nl/wp-content/uploads/2018/07/HAQ-Instructions.pdf">HAQ-DI</a> · <a target="_blank" rel="noopener noreferrer" href="https://lifesciences.rws.com/lupusqol/faqs">LupusQoL</a>.</p>`,act('reset','Reiniciar caso','secundario')+act('close','Volver','principal'))
}
const examples={RAPID3:[0,1,1,0,2,0,0,1,0,1,4,3],'HAQ-DI':[1,1,0,0,1,0,0,0,1,0,2,0,1,0,1,0],Constantes:[124,76,72],'PsAID-12':[4,5,3,2,3,4,6,2,4,1,2,1],EVA:[3,4],BASDAI:[5,4,3,2,4,1.5],BASFI:[3,4,2,1,2,4,3,2,2,5],'EVA LES':[3,6,4],'Impacto cotidiano':['Moderada'],ESSPRI:[6,5,4],Sequedad:[7,4]}
function fill(){
 init(id);s.identidad='Comprobada';s.salida=resolutions[0]
 for(let k of keys()){let t=s.tests[k];if(!t.modo)t.modo=['HAQ-DI','PsAID-12'].includes(k)?forms[2]:forms[0];if(isScale(k))t.formato='EVA de 0 a 10'
 fields(k).forEach((i,j)=>t.items[i]=String(examples[k][j]))
 if(k==='ESSPRI')t.ref='PRO-058';else if(!['Constantes','LupusQoL'].includes(k))t.horaRespuesta=p[8]
 }
 dirty=true;render();$('notice').textContent='Ejemplo completo. Puedes modificar las respuestas y abrir la vista de Reuma.'
}
const go=k=>$(k)?.scrollIntoView({block:'start'})
function tab(k){active=k;render();go('registro')}
const sure=()=>!dirty||confirm('Se descartarán los datos actuales del ejemplo. ¿Continuar?')
document.addEventListener('click',ev=>{
 const btn=ev.target.closest('button[data-do]');if(!btn)return
 const [cmd,k,v]=btn.dataset.do.split(':')
 switch(cmd){
 case 'close':$('dlg').close();break
 case 'review':review();break
 case 'check':check();break
 case 'note':copy(true);break
 case 'excel':copy();break
 case 'headers':copy('headers');break
 case 'about':guide();break
 case 'reset':if(sure()){$('dlg').close();init(id)}break
 case 'fill':if(sure())fill();break
 case 'fold':expanded=!expanded;fold();break
 case 'go':go(k);break
 case 'tab':tab(k);break
 case 'jump':$('dlg').close();if(keys().includes(k))tab(k);else go(k);break
 case 'first':{const d=calc(active),i=d.missing[0];if($(i))$(i).focus();else if(i)document.querySelector('#registro .question button,#registro [data-key$="informe"]')?.focus();else go('registro');break}
 case 'pick':set(k,v);dirty=true;render(btn);break
 case 'add':openModal('Añadir una medición','<p>Se conservará el encargo original.</p>'+r[4].filter(k=>!keys().includes(k)).map(k=>act('extra:'+k,icon('add')+k+' · '+explain[k][0],'secundario')).join('')+(['ar','aps'].includes(p[3])?strip('RAPID3 ya incluye dolor y global. Añade el otro bloque solo si corresponde a una recogida distinta. No se trasladan valores entre instrumentos.'):'') );break
 case 'extra':$('dlg').close();s.tests[k]=fresh(k);dirty=true;tab(k);break
 case 'remove':if(confirm('¿Quitar este bloque añadido y sus respuestas?')){delete s.tests[active];dirty=true;tab(keys()[0])}break
 case 'history':openModal('ESSPRI ya disponible', '<b>DEMO-058 · PRO-058 · 28/12/2026 · 08:40</b><p>Respondido por el paciente sin ayuda · Últimas dos semanas · Mismo encargo DEM-058.</p>'+strip('Sequedad 6 · Fatiga 5 · Dolor 4 · ESSPRI 5 / 10')+'<p>Comprueba paciente, versión, periodo y procedencia. Vincular mantiene la referencia al original. Si necesitas otra medición, registra por qué.</p>'+sel('razonRepetir','Motivo para repetir',['Cambio referido','Revisión solicitada','Respuesta previa dudosa','Versión no comparable']),act('repeat','Repetir con motivo','secundario')+act('link','Comprobado · Vincular','principal'));break
 case 'repeat':if(!s.razonRepetir){$('dialogMsg').textContent='Elige el motivo para repetir.';break}
 if(linked())s.tests.ESSPRI=fresh('ESSPRI')
 s.tests.ESSPRI.repetir=s.razonRepetir;$('dlg').close();dirty=true;tab('ESSPRI');break
 case 'link':if(s.identidad!=='Comprobada'){$('dialogMsg').textContent='Comprueba primero la identidad en Preconsulta.';break}
 if(calc('ESSPRI').n&&!confirm('Se descartarán las respuestas de este borrador. ¿Vincular el original?'))break
 s.tests.ESSPRI={...fresh('ESSPRI'),ref:'PRO-058',modo:forms[0],items:{esspriSequedad:'6',esspriFatiga:'5',esspriDolor:'4'}};$('dlg').close();dirty=true;tab('ESSPRI');break
 case 'unlink':s.tests.ESSPRI=fresh('ESSPRI');dirty=true;tab('ESSPRI');break
 }
})
document.addEventListener('input',ev=>{
 let el=ev.target,k=el.dataset.key;if(!k||el.tagName==='SELECT')return
 dirty=true;set(k,el.value)
 if(el.type==='number'){s.tests[active].invalid[el.id]=!el.validity.valid;el.setAttribute('aria-invalid',!el.validity.valid)}
 if(k.includes('.items.')&&calc(active).full)s.tests[active].motivo=''
 update()
})
document.addEventListener('change',ev=>{
 let el=ev.target,k=el.dataset.key;
 if(el.id==='case'){if(sure())init(Number(el.value));else el.value=id;return}
 if(!k||el.tagName!=='SELECT')return
 if(k==='situacion'&&el.value!==s.situacion){
 if(inVisit()&&dirty&&!confirm('Al cambiar de situación se descartan las respuestas de esta visita. ¿Continuar?')){el.value=s.situacion;return}
 s.tests={};for(let k of r[3])s.tests[k]=fresh(k);active=r[3][0];s.identidad=s.salida=s.accion=s.motivoMedico=s.cuando=''
 }
 set(k,el.value);dirty=true
 if(k==='razonRepetir')return
 if(k.includes('.items.')&&calc(active).full)s.tests[active].motivo=''
 if(k==='situacion')render();else if(k.endsWith('.salida')){render();$('specific').open=true;document.querySelector('[data-key="'+k+'"]').focus({preventScroll:true})}else update()
})
$('case').innerHTML=paths.map((r,j)=>option(String(j),r[0]+' · '+patients[j][1],'' )).join('');$('iconuser').innerHTML=icon('user');init(0)
