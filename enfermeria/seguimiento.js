const moduloEnf = 2;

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
const situation=['Atendido','No acude','Sin respuesta','Reprogramado'], resolutions=['Resuelto por Enfermería','En seguimiento por Enfermería','Requiere valoración','Seguimiento y valoración'];
let id,p,r,s,active,dirty,preview,expanded=false;
const keys=()=>Object.keys(s.tests),fields=k=>[...(k==='RAPID3'?Q.mdhaq.ids:[]),...pros[k][0]],inVisit=()=>s.situacion==='Atendido',isScale=k=>k.startsWith('EVA')||k==='Sequedad',linked=()=>s.tests.ESSPRI?.ref, path=(k,v)=>'tests.'+k+'.'+v;
function fresh(k){return {origen:'Seguimiento enfermero',modo:k==='Constantes'?'Medición directa':k==='LupusQoL'?'Documento externo':'',periodo:explain[k][2],formato:isScale(k)?'':undefined,items:{},invalid:{},motivo:''}}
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
function panel(){
 const k=active,t=s.tests[k],a=explain[k],sk=v=>path(k,v),it=v=>sk('items.'+v)
 let h='<div class="row spread"><h3>'+a[0]+'</h3><div class="row"><small>'+t.origen+'</small>'+act('remove','Quitar')+'</div></div>'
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
 return h+'<div class="row spread out"><span id="bottomScore"></span><div class="row">'+act('first','Ir al primer hueco')+(next?act('tab:'+next,'Siguiente · '+next+icon('arrow'),'secundario'):'')+'</div></div>'
}
function line(k){
 const d=calc(k),t=s.tests[k]
 return [k,d.state,d.value!=null?d.score:'',d.detail,d.full?'':t.motivo,t.ref?'Registro '+t.ref+' · 08:40':t.repetir?'Repetición confirmada':'',d.n?t.modo:'',isScale(k)&&d.n?[t.formato,t.periodo].filter(Boolean).join(' · '):'',d.n&&t.horaRespuesta&&!t.ref?'Respondido a las '+t.horaRespuesta:'',output(k)].filter(Boolean).join(' · ')
}
function result(k){
 const t=s.tests[k],d=calc(k),a=explain[k]
 return {instrumento:k,version:a[1],origen:t.origen,estado:d.state,resultado:output(k),destino:'Reumatología',medicionId:d.n?(t.ref||p[2]+'-'+k+'-DEMO'):null,idioma:'es',respondente:d.n&&!['Constantes','LupusQoL'].includes(k)?'Paciente':null,modo:d.n?t.modo:null,periodo:d.n?t.periodo:null,formato:t.formato||null,ref:t.ref||null,repeticion:t.repetir||null,horaOrigen:t.ref?'08:40':d.n?t.horaRespuesta||null:null,fechaRegistro:s.fecha,horaInicioActo:s.hora,items:t.ref?null:Object.fromEntries(fields(k).map(i=>[i,d.missing.includes(i)?null:i.startsWith('haqAyuda')?t.items[i]==='1':isNaN(t.items[i])?t.items[i]:Number(t.items[i])])),faltan:d.missing,motivo:d.full?null:t.motivo||null,fnRaw:d.base,total:d.value,detalle:d.detail,algoritmo:previous[k]?(k==='PsAID-12'?'EULAR-12 · 12/12 · ENF-03.2':'Reuma bcccb395 · ENF-03.2'):null}
}
const examples={RAPID3:[0,1,1,0,2,0,0,1,0,1,4,3],'HAQ-DI':[1,1,0,0,1,0,0,0,1,0,2,0,1,0,1,0],Constantes:[124,76,72],'PsAID-12':[4,5,3,2,3,4,6,2,4,1,2,1],EVA:[3,4],BASDAI:[5,4,3,2,4,1.5],BASFI:[3,4,2,1,2,4,3,2,2,5],'EVA LES':[3,6,4],'Impacto cotidiano':['Moderada'],ESSPRI:[6,5,4],Sequedad:[7,4]}
const go=k=>$(k)?.scrollIntoView({block:'start'})
const sure=()=>!dirty||confirm('Se descartarán los datos actuales del ejemplo. ¿Continuar?')
const cases=[
 ['Función de las manos y uso del tratamiento','Abrir envases con menos ayuda','Presencial',['evol','dx','tx','meta'],['Tratamiento A','Tratamiento B'],'Revisa cómo se desenvuelve en casa y si mantiene el uso acordado de cada tratamiento.'],
 ['Cambios en piel y acceso al tratamiento','Mantener la actividad laboral','Teléfono',['evol','dx','tx','coord'],['Tratamiento C'],'Comprueba una dificultad de acceso y separa los cambios de piel de los articulares.'],
 ['Movilidad y actividad habitual','Retomar los paseos acordados','Presencial',['evol','dx','pro','meta'],['Tratamiento D'],'Compara el BASFI que responde el paciente con una medición de movilidad realizada en consulta.'],
 ['Revisión de síntomas y controles','Revisar los controles pendientes','Presencial',['evol','dx','seg','pro','inc'],['Tratamiento E'],'Registra una incidencia y prepara la petición de valoración. El envío y el acuse se documentan aparte.'],
 ['Sequedad y continuidad de cuidados','Reducir la interferencia al comer','Presencial',['dx','pro','apoyo','meta'],[],'Revisa el ESSPRI ya disponible y registra por separado el seguimiento oral y ocular.']
]
let c,current;
const title=k=>({evol:'Evolución',dx:['Función y manos','Articulaciones y piel','Movilidad','Síntomas de LES','Ojo y boca'][id],tx:'Tratamiento',seg:'Seguridad',inc:'Incidencia',meta:'Objetivos',prev:'Prevención',apoyo:'Apoyo',coord:'Coordinación',pro:'PROs y medidas',agenda:'Intento de contacto'})[k]
const fullTitle=k=>({evol:'Cambios desde la última revisión',tx:'Uso real, adherencia y tolerancia',seg:'Controles y seguridad',inc:'Incidencia comunicada u observada',meta:'Revisión del objetivo con el paciente',prev:'Hábitos y prevención',apoyo:'Impacto en la vida diaria',coord:'Comunicación con otro equipo',agenda:'Gestión del contacto'})[k]||title(k)
const code=k=>({evol:'I11',dx:'I'+(17+id),tx:'I13 · I14',seg:'B40',inc:'B30',meta:'I12',prev:'I15',apoyo:'I16',coord:'B32',pro:'I04 · I05 · I06',agenda:'B02'})[k]
const catalog=['evol','dx','tx','seg','inc','meta','prev','apoyo','coord','pro'],teams=['Reumatología','Farmacia Hospitalaria','Atención Primaria','Medicina Preventiva','Dermatología','Oftalmología','Odontología','Rehabilitación','Trabajo Social','Hospital de Día'],change=['Mejor','Sin cambios','Peor','Nuevo','No sabe'],yes=['Sí','No','No sabe'],rev=['Sin cambios referidos','Mejoría','Empeoramiento','Síntoma nuevo','No explorado'],timeFrames=['Desde la última visita','Última semana','Últimos 30 días','Últimos 3 meses']
const menu=()=>[...new Set([...r[3],...r[4],'Constantes'])]
const blocks=()=>Object.keys(s.b),data=k=>s.b[k]?.d||{},out=k=>s.b[k].o,output=()=>out('pro').tipo, newBlock=()=>({d:{},o:{},estado:'Revisado'})
const bool=x=>Array.isArray(x)?x.length>0:present(x)
const yn=['Sí','No','No consta'],omit=['Paciente declina','No hay tiempo','Faltan datos','Limitación del canal','Se pospone por incidencia','No procede en este contacto']
const needsFollow=x=>[resolutions[1],resolutions[3]].includes(x),needsReview=x=>resolutions.slice(2).includes(x)
function questions(k,d=data(k)){
 let list=[]
 const q=(id,label,opts,kind='choice',optional=false)=>list.push({id,label,opts,kind,optional}),multi=(i,l,a)=>q(i,l,a,'multi'),drop=(i,l,a)=>q(i,l,a,'select'),num=(i,l,attrs,op=false)=>q(i,l,attrs,'number',op)
 if(s.b[k]?.estado==='No revisado'){drop('omision','Motivo',omit);return list}
 if(k==='agenda'){
 drop('via','Gestión realizada',['Llamada sin respuesta','Cita no atendida','Cambio de cita solicitado','Reprogramación confirmada','Intento de contacto por canal autorizado'])
 q('aviso','¿Ha quedado informado el paciente?',yn)
 }
 if(k==='evol'){
 q('referencia','Referencia que usa el paciente',['Última revisión de Reuma','Último contacto enfermero','Otro momento','No puede comparar'])
 q('cambio','Cómo se encuentra en conjunto',change)
 multi('areas','Áreas revisadas',['Dolor','Fatiga','Rigidez','Movilidad','Sueño','Autonomía','Otros síntomas'])
 for(let a of d.areas||[])q('evo'+a,a+' · evolución referida',change)
 if(d.areas?.includes('Rigidez'))num('rigidezMatutinaMin','Rigidez matutina · minutos si se conocen','min="0" max="1440" step="1"',true)
 if([d.cambio,...(d.areas||[]).map(a=>d['evo'+a])].some(x=>['Peor','Nuevo'].includes(x))){
 drop('desde','Desde cuándo',['Hoy','En la última semana','Hace más de una semana','Desde la última revisión','No precisa'])
 q('patron','Patrón',['Continuo','Intermitente','Puntual','No consta'])}
 q('impacto','Interferencia en el día a día',['Ninguna','Leve','Moderada','Importante','No valorada'])
 if(['Leve','Moderada','Importante'].includes(d.impacto))multi('limita','Qué ha limitado',['Autocuidado','Trabajo','Estudios','Descanso','Cuidados a terceros','Ocio','Desplazamientos'])
 }
 if(k==='dx'){
 if(!id){
 multi('tarea','Actividad revisada',['Vestirse','Abrir envases','Aseo','Cocinar','Usar el móvil','Trabajo manual','Desplazarse'])
 q('ayuda','Autonomía referida',['Sin ayuda','Con dispositivo','Con ayuda de otra persona','No puede realizarla','No consta'])
 q('proteccion','Protección articular',['Repasada','Práctica observada','Necesita apoyo','No abordada'])
 }
 if(id===1){
 for(let [a,l] of [['articular','Articulaciones'],['entesis','Zonas de inserción tendinosa'],['piel','Piel'],['unas','Uñas']])q(a,l+' · según el paciente',rev)
 q('derma','Seguimiento en Dermatología',['Cita prevista','Ya valorado','Necesita coordinación','No consta','No procede'])
 }
 if(id===2){
 q('movilidad','Movilidad referida',change);q('dolorNocturno','Dolor nocturno referido',yes)
 q('actividad','Actividad física acordada',['La mantiene','Parcial','Interrumpida','Sin objetivo previo','No revisada'])
 q('medida','Exploración realizada',['No realizada','Schöber','Distancia occipucio-pared'])
 if(['Schöber','Distancia occipucio-pared'].includes(d.medida)){
 drop('metodo','Método documentado',d.medida==='Schöber'?['Schöber clásico','Schöber modificado']:['Distancia occipucio-pared en bipedestación'])
 num(d.medida==='Schöber'?'schober':'distanciaOP','Primera medición · cm','min="0" step="0.1"')
 num('repeticion','Segunda medición · cm, si se repite','min="0" step="0.1"',true)}
 }
 if(id===3){
 multi('dominios','Áreas exploradas',['Piel y mucosas','Articular','Fatiga','Síntomas generales','Cambios urinarios','Otros cambios'])
 for(let a of d.dominios||[])q('les'+a,a+' · relato del paciente',rev.slice(0,4))
 q('orina','Tira de orina',['No realizada','Resultado documentado','Pendiente','No consta'])
 if(d.orina==='Resultado documentado')drop('proteinuria','Proteinuria según lectura registrada',['Negativa','Trazas','1+','2+','3+','4+','No interpretable'])
 q('foto','Fotoprotección',['Revisada','Precisa refuerzo','No abordada'])
 }
 if(id===4){
 for(let a of ['Ocular','Oral']){q('sequedad'+a,'Sequedad '+a.toLowerCase(),change);drop('revision'+a,'Revisión de '+(a==='Oral'?'Odontología':'Oftalmología'),['Realizada','Cita prevista','Pendiente de cita','No consta','No procede'])}
 multi('actividad','Repercusión referida',['Comer','Hablar','Leer','Dormir','Trabajar','Sin interferencia','No explorada'])
 }
 drop('actuacion','Actuación de Enfermería',['Valoración y registro','Educación individual','Adaptación de tareas','Repaso de ejercicios acordados','Revisión de autocuidados','Coordinación solicitada','Necesidad pendiente'])
 }
 if(k==='tx'){
 multi('lineas','Tratamientos revisados',[...c[4],'Otro referido por el paciente','Sin tratamiento referido','No se puede contrastar'])
 for(let a of d.lineas||[]){
 if(['Sin tratamiento referido','No se puede contrastar'].includes(a)){q('contraste','Relación con la ficha de Reuma',['Coincide','Hay diferencia','No se puede verificar']);continue}
 let l=a+' · ',t=(i,label,opts,kind='choice')=>q(a+'_'+i,l+label,opts,kind)
 if(a.startsWith('Otro'))t('producto','identificación',['Producto F de prueba','Producto G de prueba','Pendiente de identificar'],'select')
 t('uso','uso según el paciente',['En uso','No iniciado','Interrumpido','Finalizado','No sabe'])
 t('discordancia','contraste con Reuma',['Coincide','Uso distinto','Pauta diferente','No figura','Sin verificar'])
 if(!['No iniciado','No sabe'].includes(d[a+'_uso'])&&d[a+'_uso']){
 t('periodo','periodo revisado',timeFrames,'select')
 t('omisiones','dosis olvidadas',yes)
 if(d[a+'_omisiones']==='Sí')num(a+'_numero',l+'número de olvidos, si se conoce','min="1" step="1"',true)
 t('pausa','interrupciones durante el periodo',yes)
 if(d[a+'_pausa']==='Sí')t('quien','origen de la interrupción',['Indicación profesional','Decisión del paciente','Falta de acceso','No consta'])
 t('tolerancia','tolerancia referida',['Sin problemas referidos','Molestias referidas','No valorable'])
 }
 t('barrera','barreras identificadas',['Olvido','Acceso o suministro','Dudas','Técnica','Tolerancia','Organización','Ninguna referida','No explorada'],'multi')
 t('apoyo','actuación',['Contraste y registro','Recordatorio acordado','Revisión de técnica','Coordinación con FH','Duda para Reuma','Pendiente de abordar'],'select')
 }
 }
 if(k==='seg'){
 q('sintomas','¿Refiere síntomas de posible infección?', ['Actuales','Recientes','No refiere','No explorado'])
 q('reaccion','¿Refiere alguna reacción?', ['Local','General','Ambas','No refiere','No explorado'])
 q('analitica','Analítica de control',['Revisada según plan','Hecha, falta revisar','Pendiente','No consta','No procede'])
 q('vacunas','Revisión del calendario vacunal',['Revisado','Pendiente','No consta','No procede'])
 q('tecnica','Técnica de administración',['Observada','Revisada verbalmente','No revisada','No procede'])
 if(['Observada','Revisada verbalmente'].includes(d.tecnica))q('refuerzo','¿Requiere refuerzo?',yn)
 }
 if(k==='inc'){
 q('fuente','Origen',['Paciente','Persona cuidadora','Observación directa','Documento revisado'])
 multi('tipo','Qué se ha comunicado u observado',['Síntomas de infección','Reacción local','Reacción general','Cambio de síntomas','Problema de administración','Problema de acceso','Otra incidencia'])
 drop('inicio','Inicio referido',['Hoy','Últimos 7 días','Anterior','No consta'])
 q('alarma','Comprobación según protocolo local',['Señal identificada','Sin señal identificada','Pendiente','No valorable'])
 q('accion','Actuación realmente realizada',['Circuito local activado','Aviso directo al equipo','Revisión por el equipo','Registro y seguimiento','Actuación pendiente'])
 q('notificacion','Notificación formal',['Realizada','Pendiente','No consta','No procede'])
 if(d.notificacion==='Realizada')drop('ref','Referencia de prueba',['NOT-DEMO-1','NOT-DEMO-2'])
 q('estado','Situación conocida',['Persiste','En mejoría','Resuelta según consta','Desconocida'])
 }
 if(k==='meta'){
 q('comentado','Revisado con la persona',['Sí','No ha sido posible','Prefiere posponerlo'])
 if(d.comentado==='Sí'){
 q('avance','Avance de la meta anterior',['Alcanzada','Parcial','Sin avance','No valorable'])
 q('meta','Qué se acuerda',['Mantener la meta','Ajustarla','Nueva meta','Cerrar la meta'])
 if(['Ajustarla','Nueva meta'].includes(d.meta))drop('nueva','Objetivo pactado',['Mejorar autonomía','Organizar las tomas','Recuperar actividad habitual','Revisar cuidados de piel','Reducir interferencia de la sequedad','Completar los controles'])
 if(d.meta&&d.meta!=='Cerrar la meta')drop('medida','Medida acordada',['Practicar la tarea elegida','Usar el apoyo acordado','Registrar dificultades','Revisar el plan de actividad','Utilizar un recordatorio','Revisar en la próxima visita'])
 }}
 if(k==='prev'){
 multi('factores','Ámbitos revisados',['Actividad física','Tabaco','Alimentación','Descanso','Prevención cardiovascular','Vacunación','Salud ósea'])
 for(let a of d.factores||[])q('factor'+a,a,['Objetivo mantenido','Dificultad referida','Quiere apoyo','Ya lo sigue otro equipo','Sin datos suficientes'])
 drop('intervencion','Actuación',['Revisión','Educación breve','Acuerdo de autocuidado','Coordinación','Pendiente'])
 drop('equipo','Quién lo sigue',['Enfermería de Reuma','Atención Primaria','Preventiva','Otro equipo','Sin concretar'])
 }
 if(k==='apoyo'){
 multi('ambito','Ámbito explorado',['Emocional','Social','Familiar','Laboral','Estudios','Cuidados'])
 q('necesidad','Necesidad de apoyo',['Lo solicita','Se detecta dificultad','No refiere necesidad','No desea hablarlo'])
 q('respuesta','Respuesta acordada',['Escucha y orientación','Apoyo ofrecido','Acepta derivación','Prefiere posponerlo','Sin actuación adicional'])
 }
 if(k==='coord'){
 drop('equipo','Destinatario',teams);drop('asunto','Objeto',['Acceso al tratamiento','Diferencia en el uso','Incidencia','Control pendiente','Revisión de síntomas','Apoyo adicional','Cita'])
 q('estado','Estado real',['Por enviar','Enviado','Recepción confirmada','Con respuesta'])
 if(d.estado&&d.estado!=='Por enviar'){q('canal','Vía utilizada',['Teléfono','Presencial','Canal corporativo']);q('envio','Fecha de envío',null,'date')}
 if(['Recepción confirmada','Con respuesta'].includes(d.estado))q('acuse','Fecha de recepción confirmada',null,'date')
 if(d.estado==='Con respuesta')drop('respuesta','Respuesta',['Valoración acordada','Cita confirmada','Solicitan información','Resuelto por el equipo','Seguimiento indicado'])
 q('informado','Paciente informado',yn)
 }
 return list
}

const dates=['Hoy','En la próxima consulta','Al recibir el resultado','Al recibir respuesta','Fecha concreta'],actions=['Recontactar','Completar valoración','Revisar el control','Verificar acceso','Confirmar recepción','Reforzar técnica','Revisar el objetivo','Coordinar cita'],asksList=['Cambio de síntomas','Incidencia comunicada','Diferencia en el uso','Problema de acceso','Duda sobre controles','Revisión funcional','Apoyo o coordinación','Gestión de cita']
function init(n){window.registroClave=parent.clave();
 id=n;p=patients[id];r=paths[id];c=cases[id];s={fecha:day,hora:p[8],canal:c[2],tipo:'Programado',situacion:'Atendido',identidad:'',plan:'',tests:{},b:{},invalid:{},autor:'ENF-DEMO-01'}
 for(let k of c[3])s.b[k]=newBlock()
 active=['RAPID3','PsAID-12','BASFI','Constantes','ESSPRI'][id]
 if(s.b.pro)s.tests[active]=fresh(active)
 dirty=expanded=false;current=blocks()[0];$('case').value=id;$('notice').textContent=''
 let vals={idPaciente:'DEMO-'+p[2].split('-')[1],nombrePaciente:'Paciente de prueba '+(id+1),fechaVisita:day,sexoPaciente:p[5],fechaNacimiento:p[4],fechaInicioTratamiento:c[4].length?p[6]:'',tratamientoActual:c[4].join(' · ')||'Sin dato en la última visita',diagnosticoPrimario:p[3],diagnosticoSecundario:'No consta en el ejemplo'}
 Object.entries(vals).forEach(([k,v])=>$(k).value=v)
 $('fechaVisita').readOnly=true;$('dx').textContent=r[0];$('brief').innerHTML='<b>'+p[1]+' · '+dateES(day)+'</b><br>'+c[5]
 $('ptitle').textContent=vals.idPaciente+' · '+r[1]
 $('compact').innerHTML='<b>Reuma · 21/09/2026</b> &nbsp; '+vals.tratamientoActual+' &nbsp; · &nbsp; <span class="muted">Solo lectura</span>'
 $('order').innerHTML='<div><small>Plan de seguimiento · SEG-'+p[2]+'</small><b>'+c[0]+'</b></div><div><small>Última meta · Enfermería</small><b>'+c[1]+'</b></div>'
 fold();render();window.scrollTo(0,0)
}
function context(){
 return '<section class="pane" id="contacto"><div class="row spread"><h2 class="seccion-titulo">Contacto de Enfermería</h2><small>A02 · '+p[1]+' · '+dateES(day)+'</small></div><div class="grid five">'+sel('tipo','Seguimiento',['Programado','Telefónico pactado','Tras incidencia','Revisión de objetivo','Tras inicio o cambio'],'')+sel('canal','Canal',['Presencial','Teléfono','Videollamada','Mensajería autorizada'],'')+sel('situacion','Contacto',situation,'')+input('hora','Hora','time')+sel('identidad',inVisit()?'Identidad':'Ficha del intento',['Comprobada','Dudosa','Sin comprobar'])+'</div>'+(inVisit()?'<div class="mt">'+group('plan','Objetivo de hoy',['Según el plan','Revisión parcial','Nueva necesidad'])+'</div>'+(s.plan&&s.plan!=='Según el plan'?sel('motivo','Prioridad actual',['Síntomas','Uso o acceso','Controles','Autonomía','Apoyo','Técnica','Coordinación']):''):'')+'</section>'
}
const brief=k=>({evol:'Registra lo que refiere el paciente. Los hallazgos observados se anotan por separado.',tx:'Última visita de Reuma · '+(c[4].join(' y ')||'Sin dato de tratamiento')+'. El registro previo no acredita el uso actual. La prescripción permanece intacta.',dx:['Revisa la actividad que limita al paciente y el apoyo que utiliza.','Distingue lo que refiere en cada zona. Sin atribuir actividad clínica.','El BASFI se recoge en PROs y medidas. Aquí se registran movilidad referida y exploración directa.','Recoge los cambios sin atribuirlos a actividad del lupus. La presión arterial se registra en PROs y medidas.','Diferencia los síntomas por localización y las revisiones externas.'][id],meta:'Meta previa · '+c[1],inc:'Registra hechos y actuaciones. Ante una señal de alarma aplica el circuito del centro. Esta maqueta no envía avisos.',coord:'Registra solo lo que ya ha ocurrido. Preparar una nota no equivale a comunicarla.',seg:'Documenta qué se ha revisado. La valoración clínica y las decisiones de tratamiento corresponden al equipo responsable.',apoyo:'Recoge la necesidad y la respuesta acordada sin introducir detalles personales.',prev:'Distingue lo abordado hoy de lo que ya sigue otro equipo.',agenda:'El paciente no ha sido atendido. Solo se registra la gestión y su continuidad.'})[k]
const questionUI=(k,f)=>{
 const key='b.'+k+'.d.'+f.id
 if(f.kind==='select')return sel(key,f.label,f.opts)
 if(['date','number'].includes(f.kind))return input(key,f.label,f.kind,(f.opts||'max="'+day+'"')+' id="'+e(f.id)+'" '+(s.invalid[key]?'aria-invalid="true"':''))
 return group(key,f.label,f.opts,f.kind==='multi')
}
function measure(){
 return '<div id="registro"><div class="row spread"><strong>Cuestionarios y medidas</strong>'+act('add',icon('add')+'Añadir medición','secundario')+'</div>'+(keys().length?'<div class="tabs">'+keys().map((k,j)=>'<button data-do="tab:'+k+'" aria-pressed="'+(k===active)+'"><span>'+k+'<small id="tab'+j+'"></small></span></button>').join('')+'</div>'+panel():strip('Selecciona el cuestionario o la medición que se va a realizar.'))+'</div>'
}
function risk(k){
 let d=data(k),v=Object.values(d)
 if(s.b[k].estado==='No revisado')return d.omision==='No procede en este contacto'?'':'pending'
 if(k==='seg'&&(['Actuales','Recientes'].includes(d.sintomas)||['Local','General','Ambas'].includes(d.reaccion)))return 'inc'
 if(k==='tx'&&v.includes('Molestias referidas')&&(!s.b.inc||s.b.inc.estado!=='Revisado'))return 'inc'
 if(k==='inc'&&(d.alarma==='Señal identificada'||d.accion==='Actuación pendiente'||d.alarma==='Pendiente'||d.alarma==='No valorable'))return 'review'
 if(k==='tx'&&v.some(x=>['Uso distinto','Pauta diferente','No figura','Hay diferencia','Duda para Reuma'].includes(x)))return 'review'
 if(k==='tx'&&v.some(x=>['Sin verificar','No se puede verificar','Interrumpido','No se puede contrastar'].includes(x)))return 'pending'
 if(k==='agenda'||(k==='coord'&&d.estado!=='Con respuesta')||(k==='pro'&&keys().some(x=>!calc(x).full&&s.tests[x].motivo!=='No procede según Reuma'))||(s.b[k].estado==='No revisado'&&d.omision!=='No procede en este contacto')||(k==='seg'&&(['Pendiente','Hecha, falta revisar'].includes(d.analitica)||d.refuerzo==='Sí'||d.vacunas==='Pendiente'))||v.includes('Necesidad pendiente')||v.includes('Necesita coordinación')||v.includes('Pendiente de abordar')||v.includes('Duda para Reuma')||v.includes('Actuación pendiente')||(k==='inc'&&d.notificacion==='Pendiente'))return 'pending'
 return ''
}
function outcome(k){
 let z=out(k),a='b.'+k+'.o.',f=needsFollow(z.tipo),m=needsReview(z.tipo),riskType=risk(k)
 return '<div class="route">'+(riskType==='inc'?strip('Documenta la incidencia y su actuación. '+act('incident',s.b.inc?'Revisar incidencia':'Añadir incidencia','secundario'),'warn'):riskType==='review'?strip('La maqueta solicita dejar una valoración identificada. Esta selección no avisa al destinatario.','warn'):riskType==='pending'?strip('Hay una actuación pendiente. Indica quién la revisará y cuándo.','warn'):'')+group(a+'tipo','Resultado de este bloque',resolutions)+((f||m)?'<div class="grid mt">'+(f?sel(a+'accion','Seguimiento de Enfermería',actions):'')+(m?sel(a+'equipo','Equipo al que se solicita valoración',teams)+sel(a+'pregunta','Qué se pide revisar',asksList):'')+sel(a+'hito','Próxima comprobación',dates)+(z.hito==='Fecha concreta'?input(a+'fecha','Fecha prevista','date','min="'+day+'"'):'')+'</div><small>La tarea permanece en Enfermería hasta confirmar la recepción. No se envían avisos.</small>':'')+'</div>'
}
function work(){
 const k=current,b=s.b[k],n=blocks().indexOf(k),nx=blocks()[n+1]
 return '<section id="work" class="pane"><div class="row spread"><h2 class="seccion-titulo">'+(inVisit()?'Seguimiento de hoy':'Contacto no realizado')+'</h2>'+(inVisit()?act('choose',icon('add')+'Elegir intervenciones','secundario'):'')+'</div><div class="tabs big">'+blocks().map((a,i)=>'<button data-do="section:'+a+'" aria-pressed="'+(a===k)+'"><span class="index">'+(i+1)+'</span><span>'+title(a)+'<small id="stat'+i+'"></small></span></button>').join('')+'</div><div class="row spread"><h3>'+fullTitle(k)+'</h3>'+(k==='agenda'||k==='pro'?'<small>'+code(k)+'</small>':sel('b.'+k+'.estado','Alcance',['Revisado','No revisado'],''))+'</div>'+(k==='pro'?measure():'<p class="muted mt">'+brief(k)+'</p><div class="questions">'+questions(k).map(q=>questionUI(k,q)).join('')+'</div>')+outcome(k)+'<div class="row spread out"><small id="progress"></small>'+act(nx?'section:'+nx:'go:cierre',nx?'Siguiente · '+title(nx)+icon('arrow'):'Revisar el cierre'+icon('arrow'),'secundario')+'</div></section>'
}
function closing(){return '<section id="cierre" class="pane"><div class="row spread"><h2 class="seccion-titulo">Resumen y continuidad</h2>'+act('bulk','Resolver bloques completos sin pendientes','secundario')+'</div><div id="recap"></div><div id="errors" role="status"></div></section><p class="muted">ENF-03.3 · Datos ficticios. Al recargar se descarta la sesión. La copia de prueba no escribe en ningún libro ni comunica con otros profesionales.</p>'}
function render(anchor){
 const pos=anchor?.getBoundingClientRect().top,cmd=anchor?.dataset.do,focus=anchor?.dataset.key
 $('form').innerHTML=context()+work()+closing()
 if(s.situacion==='Atendido'&&!dirty){let bt=document.createElement('button');bt.id='atajo';bt.type='button';bt.className='nx-boton nx-boton--secundario';bt.textContent='Llamada sin respuesta';bt.onclick=()=>{changeValue('situacion','Sin respuesta',bt);s.canal='Teléfono';s.b.agenda.d.via='Llamada sin respuesta';dirty=true;render()};$('form').querySelector('section').prepend(bt)}

 if(current==='pro'&&keys().length){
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
 $('nav').innerHTML='<div class="nx-shell__seccion"><h2 class="nx-shell__titulo">En este seguimiento</h2><div class="nx-shell__lista">'+[['head','Ficha y objetivo','user'],['contacto','Contacto','clock']].map(jump).join('')+blocks().map((k,i)=>'<button class="nx-shell__enlace" data-do="section:'+k+'" aria-current="'+(k===current?'step':'false')+'">'+icon(k==='tx'?'folder':k==='inc'?'pulse':k==='meta'?'talk':'list')+title(k)+'<span id="side'+i+'"></span></button>').join('')+jump(['cierre','Resumen y continuidad','ok'])+'</div></div>'
 update()
 if(anchor){const el=cmd?[...document.querySelectorAll('[data-do]')].find(x=>x.dataset.do===cmd):document.querySelector('[data-key="'+focus+'"]');if(el){el.focus({preventScroll:true});window.scrollBy(0,el.getBoundingClientRect().top-pos)}}
}
function problems(k){
 let out=[],add=(a,b)=>out.push(b),d=data(k)
 if(k==='pro'){
 if(!keys().length)out.push('Elige una medición o quita el bloque.')
  if(inVisit())for(let k of keys()){
 const t=s.tests[k],d=calc(k)
 if(s.tests.RAPID3&&s.tests.EVA&&k==='EVA'&&calc('EVA').n&&calc('RAPID3').n&&(!t.horaRespuesta||!s.tests.RAPID3.horaRespuesta||t.horaRespuesta===s.tests.RAPID3.horaRespuesta))add(k,'EVA y RAPID3 · Si son mediciones distintas, registra ambas horas. Si son la misma, quita el bloque añadido.')
 if(d.invalid.length)add(k,k+' · Corrige los valores fuera de escala.')
 else if(!d.full&&!t.motivo)add(k,k+' · Completa los datos o indica el motivo de la omisión.')

 if(d.n&&!t.modo)add(k,k+' · Indica cómo se recogió.')
 if(d.n&&isScale(k)&&!t.formato)add(k,k+' · Falta identificar el formato de la escala.')
 if(k==='ESSPRI'&&d.n&&!t.ref&&!t.repetir)add(k,'ESSPRI · Revisa el registro de hoy antes de repetirlo.')
 }

 }else{
 let fs=questions(k),bad=fs.filter(f=>s.invalid['b.'+k+'.d.'+f.id]||(!f.optional&&!bool(d[f.id])))
 if(bad.length)out.push('Revisa «'+bad[0].label+'»'+(bad.length>1?' y '+(bad.length-1)+' campos más.':'.'))
 if(k==='coord'&&(d.acuse<d.envio||d.acuse>day||d.envio>day))out.push('Revisa el orden de envío y recepción.')

 if(k==='dx'&&d.medida&&d.medida!=='No realizada'&&s.canal!=='Presencial')out.push('La exploración directa requiere un contacto presencial.')
 if(k==='seg'&&d.tecnica==='Observada'&&['Teléfono','Mensajería autorizada'].includes(s.canal))out.push('La técnica observada requiere un canal visual.')
 }
 if(k==='pro'&&keys().includes('Constantes')&&calc('Constantes').n&&s.canal!=='Presencial')out.push('Las constantes de medición directa requieren contacto presencial.')
 if(risk(k)==='inc'&&(!s.b.inc||s.b.inc.estado!=='Revisado'))out.push('Registra la incidencia antes de cerrar.')
 return out
}
function issues(){
 let all=[],add=(a,b)=>all.push([a,b])
 if(s.identidad!=='Comprobada')add('contacto','Comprueba '+(inVisit()?'la identidad del paciente.':'la ficha del intento.'))
 if(!s.hora)add('contacto','Falta la hora.')
 if(!inVisit()&&((s.b.agenda?.d.via==='Llamada sin respuesta'&&(s.canal!=='Teléfono'||s.situacion!=='Sin respuesta'))||(s.situacion==='Sin respuesta'&&s.canal==='Presencial')||(s.situacion==='Sin respuesta'&&s.b.agenda?.d.via==='Cita no atendida')))add('contacto','Comprueba situación y canal efectivo. Una llamada sin respuesta requiere Teléfono y Sin respuesta.')
 if(s.tipo==='Telefónico pactado'&&s.canal!=='Teléfono')add('contacto','Revisa el canal del seguimiento telefónico.')
 if(inVisit()&&(!s.plan||(s.plan!=='Según el plan'&&!s.motivo)))add('contacto','Confirma el objetivo de hoy.')
 for(let k of blocks()){
 let z=out(k),f=needsFollow(z.tipo),m=needsReview(z.tipo),a=problems(k)
 let missing=!z.tipo?'Falta el resultado.':risk(k)==='review'&&!m?'Identifica la valoración pendiente.':risk(k)==='pending'&&!f&&!m?'Falta asignar la continuidad.':f&&!z.accion?'Elige la próxima actuación.':m&&(!z.equipo||!z.pregunta)?'Indica quién debe valorar y qué se pregunta.':(m||f)&&(!z.hito||z.hito==='Fecha concreta'&&(!z.fecha||z.fecha<day))?'Concreta el momento de revisión.':''

 if(a.length||missing)add(k,title(k)+' · '+(a[0]||missing))
 }
 return all
}
function routeText(k){
 const z=out(k);return [z.tipo,needsFollow(z.tipo)?z.accion:'',needsReview(z.tipo)?[z.equipo,z.pregunta].filter(Boolean).join(' · '):'',z.hito==='Fecha concreta'?dateES(z.fecha):z.hito].filter(Boolean).join(' · ')
}
function update(){
 const errs=issues()
 if(current==='pro'&&keys().length){
  const d=calc(active)
 keys().forEach((k,i)=>{const a=calc(k);$('tab'+i).textContent=a.state+' · '+a.n+'/'+a.N;$('tab'+i).parentElement.parentElement.classList.toggle('done',a.full&&!errs.some(z=>z[0]===k))})
 $('score').textContent=d.score;$('counter').textContent=d.n+' de '+d.N+' datos';$('detail').textContent=d.detail;$('bottomScore').textContent=active+' · '+d.score
 $('omission').hidden=d.full||!!d.invalid.length
 if(d.full){$('omission').querySelector('select').value='';s.tests[active].motivo=''}
 document.querySelector('[data-do="first"]').hidden=d.full
 $('validation').innerHTML=d.invalid.length?strip('Revisa los campos marcados. Respeta el intervalo y los decimales indicados.','warn'):''

 }
 let complete=0
 blocks().forEach((a,i)=>{
 let done=!errs.some(t=>t[0]===a),v=$('stat'+i);v.textContent=done?'Registrado':problems(a).length?'Por completar':'Falta cierre';v.parentElement.parentElement.classList.toggle('done',done)
 $('side'+i).textContent=done?'✓':'';if(done)complete++
 })
 $('recap').innerHTML=blocks().map(k=>'<button class="summaryline" data-do="section:'+k+'"><strong>'+title(k)+'</strong><span>'+e(routeText(k)||'Falta decidir')+'</span>'+icon('arrow')+'</button>').join('')
 $('errors').innerHTML=errs.map(([k,t])=>act('jump:'+k,icon('arrow')+e(t))).join('');$('errors').hidden=!errs.length
 $('barText').innerHTML=errs.length?'<b>'+complete+' de '+blocks().length+' bloques</b> · '+errs.length+' por revisar':'<b class="ready">Registro listo para copiar</b> · '+blocks().length+' bloques'
 $('progress').textContent=errs.find(x=>x[0]===current)?.[1]||'Bloque registrado'
}

function record(k){
 let z=out(k),d=data(k),a=questions(k).filter(f=>bool(d[f.id])),b=s.b[k]
 return {id:'ACT-'+p[2]+'-'+k,intervencion:code(k),bloque:title(k),estado:k==='pro'?(keys().every(x=>calc(x).full)?'Completo':'Parcial o pendiente'):k==='agenda'?'Gestión':b.estado,datos:k==='pro'?keys().map(result):Object.fromEntries(a.map(f=>[f.id,f.kind==='number'?Number(d[f.id]):d[f.id]])),resultado:z.tipo||null,tarea:needsFollow(z.tipo)||needsReview(z.tipo)?{responsable:'Enfermería',accion:z.accion||null,equipo:z.equipo||null,pregunta:z.pregunta||null,hito:z.hito||null,fecha:z.fecha||null,estado:'Propuesta'}:null}
}
function rowData(){
 let obj={version:'ENF-03.3',tipo:inVisit()?'A02':'Gestión sin visita',id:'ENF-'+p[2]+'-DEMO',paciente:$('idPaciente').value,centro:p[1],diagnostico:p[3],fecha:s.fecha,hora:s.hora,autor:s.autor,canal:s.canal,estado:s.situacion,ficha:s.identidad,seguimiento:s.tipo,plan_id:'SEG-'+p[2],objetivo:c[0],revision:inVisit()?s.plan:'',prioridad:inVisit()?s.motivo||'':'',meta_previa:c[1],fuente_Reuma:'2026-09-21',tratamiento_registrado:c[4].join(' | '),cambio:data('evol').cambio||'',avance:data('meta').avance||'',comunicacion:data('coord').estado||'',tareas:blocks().filter(k=>record(k).tarea).length}
 if(!inVisit()){obj.meta_previa=obj.objetivo=obj.tratamiento_registrado=obj.fuente_Reuma=''}
 for(let k of [...catalog,'agenda']){
 let a=s.b[k]?record(k):null
 obj[k+'_estado']=a?.estado||'';obj[k+'_resultado']=a?.resultado||'';obj[k+'_equipo']=a?.tarea?.equipo||'';obj[k+'_plazo']=a?.tarea?.fecha||a?.tarea?.hito||'';obj[k+'_JSON']=a?JSON.stringify(a):''
 }
 for(let k of Object.keys(previous))obj[k+'_total']=s.tests[k]&&calc(k).value!=null?fmt(calc(k).value):''
 return obj
}
function narrative(k){
 let d=data(k)
 if(k==='pro')return keys().map(line).join('\n')
 return questions(k).filter(f=>bool(d[f.id])).map(f=>f.label+' — '+(Array.isArray(d[f.id])?d[f.id].join(', '):f.kind==='date'?dateES(d[f.id]):d[f.id])).join(' · ')
}
function highlights(){
 let list=[],evo=data('evol'),dx=data('dx'),tx=data('tx'),inc=data('inc'),meta=data('meta')
 const add=(a,x)=>{if(x)list.push('<li><b>'+e(a)+'</b> · '+e(x)+'</li>')}
 add('Evolución referida',[evo.cambio,...(evo.areas||[]).filter(a=>evo['evo'+a]).map(a=>a+' — '+evo['evo'+a])].filter(Boolean).join(' · '))
 if(dx.actuacion){
 let keyInfo=[['tarea','ayuda'],['articular','entesis','piel','unas'],['movilidad','actividad','dolorNocturno'],Object.keys(dx).filter(k=>k.startsWith('les')),['sequedadOcular','sequedadOral']][id]
 add(title('dx'),questions('dx').filter(f=>keyInfo.includes(f.id)&&bool(dx[f.id])).map(f=>f.label.split(' · ')[0]+' — '+[dx[f.id]].flat().join(', ')).join(' · '))
 }
 for(let a of tx.lineas||[]){
 const val=i=>tx[a+'_'+i]
 let x=[val('producto'),val('uso'),val('discordancia'),val('periodo'),val('omisiones')==='Sí'?'Olvidos '+(val('numero')||'sin cuantificar'):'',val('pausa')==='Sí'?'Interrupción · '+(val('quien')||'sin origen documentado'):'',val('tolerancia')==='Molestias referidas'?val('tolerancia'):'',tx.contraste].filter(Boolean)
 add(a,x.join(' · '))
 }
 if(inc.tipo)add('Incidencia',[inc.tipo.join(', '),inc.alarma,inc.accion,inc.estado].filter(Boolean).join(' · '))
 if(s.b.pro)for(let k of keys()){let z=calc(k);add(k,[z.state,z.value!=null?z.score:'',z.detail,s.tests[k].ref?'Referencia '+s.tests[k].ref:''].filter(Boolean).join(' · '))}
 if(meta.avance)add('Meta previa',[c[1],meta.avance,meta.meta,meta.nueva].filter(Boolean).join(' · '))
 if(!inVisit())add('Gestión',data('agenda').via)
 return list.length?'<h3>Datos clave del contacto</h3><ul class="highlights">'+list.join('')+'</ul>':''
}
function review(){
 if(s.identidad!=='Comprobada'){openModal('Comprueba la ficha del ejemplo','Confirma la identidad o la ficha del intento antes de revisar la entrega.',act('jump:contacto','Volver al contacto','principal'));return}
 let err=issues(),ctx=[$('idPaciente').value,r[0],p[1],dateES(day),s.hora,s.canal,s.situacion,s.autor].join(' · '),pending=blocks().filter(k=>record(k).tarea),ok=blocks().filter(k=>out(k).tipo===resolutions[0]&&!err.some(a=>a[0]===k))
 let headline=inVisit()?c[0]+' · '+[s.plan,s.motivo].filter(Boolean).join(' · '):'Intento sin visita clínica'
 let sections=blocks().map(k=>[fullTitle(k),narrative(k),routeText(k)])
 preview=['DEMO · Seguimiento de Enfermería',ctx,headline,...sections.map(a=>a.join('\n'))].join('\n\n')
 openModal('Qué recibe Reumatología',(err.length?strip('Borrador incompleto · '+err.length+' puntos por revisar.','warn'):'')+'<b>'+ctx+'</b><p>'+headline+'</p><h3>Requiere continuidad</h3>'+(pending.length?pending.map(k=>'<p class="report"><b>'+title(k)+'</b> · '+routeText(k)+'</p>').join(''):'<p>Sin acciones propuestas.</p>')+highlights()+'<h3>Resuelto por Enfermería</h3><p>'+(ok.map(title).join(' · ')||'Sin bloques resueltos.')+'</p><h3>Qué se ha registrado</h3>'+sections.map(a=>'<details '+(pending.some(k=>fullTitle(k)===a[0])||a[0]===title('pro')?'open':'')+'><summary>'+a[0]+'</summary><p class="reading">'+e(a[1]||'Sin datos')+'</p></details>').join('')+strip('La petición de valoración es una propuesta. '+(data('coord').estado?'Comunicación documentada · '+data('coord').equipo+' · '+data('coord').estado+'.':'No consta envío desde esta maqueta.'))+'<details><summary>Nota de evolución</summary><pre>'+e(preview)+'</pre></details>'+(!err.length?'<details><summary>Campos para Excel y detalle estructurado</summary>'+act('headers','Copiar cabeceras','secundario')+'<pre>'+e(JSON.stringify(Object.fromEntries(Object.entries(rowData()).map(([k,v])=>[k,k.endsWith('_JSON')&&v?JSON.parse(v):v])),null,2))+'</pre></details>':''),err.length?act('check','Revisar pendientes','principal'):act('note','Copiar nota','secundario')+act('excel','Copiar fila para Excel','principal'))
}
function check(){openModal('Antes de copiar',issues().map(([k,t])=>act('jump:'+k,icon('arrow')+e(t))).join(''),act('close','Seguir registrando','secundario'))}
function guide(){
 openModal('Cómo probar el seguimiento',`<p>Elige un caso y pulsa «Cargar respuestas de ejemplo» para revisar un contacto completo. También puedes empezar con el formulario vacío. Los bloques iniciales responden al plan ficticio. Personalízalos con «Elegir intervenciones».</p>
 <h3>Qué se registra hoy</h3><p>El plan anterior y la última visita de Reuma se consultan en modo lectura. El tratamiento registrado es una referencia histórica. No acredita uso, dispensación, vigencia o inicio. Si se revisan varios productos, cada uno conserva su propio relato. No se modifica la prescripción.</p>
 <p>Un bloque sin seleccionar se omite. «No revisado» deja constancia del motivo. El cierre conjunto se aplica solo a bloques contestados sin asuntos pendientes detectados y sin resultado elegido. Revisa siempre la entrega.</p>
 <h3>Qué probar en cada paciente</h3>
 <ul><li>AR · Compara dos tratamientos y comprueba la meta de autonomía.</li><li>APs · Mira el problema de acceso y la diferencia entre mensaje enviado y recibido.</li><li>EspAax · Revisa BASFI y la exploración física por separado.</li><li>LES · Abre la incidencia y comprueba el motivo de revisión y quién debe actuar.</li><li>Sjögren · Revisa un ESSPRI anterior del mismo día y sus localizaciones por separado.</li></ul>
 <h3>Reutilización y límites</h3>
 <p>ENF-02 · A02, I10–I21. Manual de práctica avanzada, secciones 2 y 9 y anexos 4.2 y 5. Reuma · promueve/nexus-v4 · bcccb395. Se reutilizan estilos, cabecera y campos de Seguimiento, el componente MDHAQ y las funciones de RAPID3, HAQ, BASDAI, BASFI y ESSPRI. ENF-03.1 aporta la estructura de contacto. ENF-03.2 aporta los cuestionarios, la entrega y la copia de prueba.</p>
 <p>HAQ-DI transcribe ocho categorías y ayudas, con al menos seis pares completos y sin pares a medias. PsAID-12 es una prueba de transcripción con doce respuestas, sin imputación. LupusQoL solo referencia un informe. Falta validar versiones, permisos y reglas con cada servicio.</p>
 <p>Los controles y las incidencias se documentan sin interpretar resultados ni establecer causalidad. Las condiciones de cierre son propuestas de diseño. Un aviso real exige usar el circuito del centro.</p>
 <h3>Prueba de Excel</h3><p>En la vista de Reuma puedes copiar las cabeceras en una hoja vacía. Copia después una sola fila por contacto, con columnas fijas y detalle JSON por bloque. Los intentos sin contacto se distinguen de las visitas. Todavía no hay contrato de importación, sincronización entre equipos ni persistencia. El ejemplo se borra al recargar.</p>`,act('reset','Reiniciar caso','secundario')+act('close','Volver','principal'))
}
function fill(){
 init(id);s.identidad='Comprobada';s.plan='Según el plan'
 const d=(k,v)=>s.b[k].d=v,o=(k,i,more={})=>s.b[k].o={tipo:resolutions[i],...more}
 for(let k of blocks())o(k,0)
 if(s.b.evol)d('evol',{referencia:'Último contacto enfermero',cambio:'Sin cambios',areas:['Dolor','Fatiga'],evoDolor:'Sin cambios',evoFatiga:'Mejor',impacto:'Leve',limita:['Autocuidado']})
 if(s.b.meta)d('meta',{comentado:'Sí',avance:'Parcial',meta:'Mantener la meta',medida:'Usar el apoyo acordado'})
 if(s.b.tx){
 let a={lineas:c[4]}
 for(let item of c[4])for(let [f,v] of Object.entries({uso:'En uso',discordancia:'Coincide',periodo:timeFrames[2],omisiones:'No',pausa:'No',tolerancia:'Sin problemas referidos',barrera:['Ninguna referida'],apoyo:'Contraste y registro'}))a[item+'_'+f]=v
 if(!id){Object.assign(a,{'Tratamiento B_omisiones':'Sí','Tratamiento B_numero':'1','Tratamiento B_barrera':['Olvido'],'Tratamiento B_apoyo':'Recordatorio acordado'});o('tx',1,{accion:'Recontactar',hito:'En la próxima consulta'})}
 else {Object.assign(a,{'Tratamiento C_uso':'Interrumpido','Tratamiento C_discordancia':'Uso distinto','Tratamiento C_pausa':'Sí','Tratamiento C_quien':'Falta de acceso','Tratamiento C_barrera':['Acceso o suministro'],'Tratamiento C_apoyo':'Coordinación con FH'});o('tx',3,{accion:'Verificar acceso',equipo:teams[0],pregunta:'Diferencia en el uso',hito:'Hoy'})}
 d('tx',a)}
 d('dx',[
 {tarea:['Abrir envases','Vestirse'],ayuda:'Con dispositivo',proteccion:'Práctica observada',actuacion:'Adaptación de tareas'},
 {articular:rev[0],entesis:rev[0],piel:rev[2],unas:rev[0],derma:'Cita prevista',actuacion:'Valoración y registro'},
 {movilidad:'Mejor',dolorNocturno:'No',actividad:'Parcial',medida:'Schöber',metodo:'Schöber modificado',schober:'4.5',repeticion:'4.6',actuacion:'Repaso de ejercicios acordados'},
 {dominios:['Fatiga','Piel y mucosas'],lesFatiga:rev[2],'lesPiel y mucosas':rev[0],orina:'No realizada',foto:'Revisada',actuacion:'Valoración y registro'},
 {sequedadOcular:'Sin cambios',sequedadOral:'Peor',revisionOcular:'Realizada',revisionOral:'Cita prevista',actividad:['Comer'],actuacion:'Revisión de autocuidados'}][id])
 if(id===1){d('coord',{equipo:teams[1],asunto:'Acceso al tratamiento',estado:'Enviado',canal:'Canal corporativo',envio:day,informado:'Sí'});o('coord',1,{accion:'Confirmar recepción',hito:'Hoy'});o('dx',2,{equipo:teams[4],pregunta:'Cambio de síntomas',hito:'En la próxima consulta'})}
 if(id===3){
 d('evol',{referencia:'Última revisión de Reuma',cambio:'Peor',areas:['Fatiga'],evoFatiga:'Peor',desde:'En la última semana',patron:'Continuo',impacto:'Moderada',limita:['Descanso']})
 d('seg',{sintomas:'Actuales',reaccion:'No refiere',analitica:'Pendiente',vacunas:'Revisado',tecnica:'No procede'})
 d('inc',{fuente:'Paciente',tipo:['Síntomas de infección'],inicio:'Últimos 7 días',alarma:'Señal identificada',accion:'Circuito local activado',notificacion:'No consta',estado:'Persiste'})
 o('seg',1,{accion:'Revisar el control',hito:'Al recibir el resultado'})
 o('inc',3,{accion:'Confirmar recepción',equipo:teams[0],pregunta:'Incidencia comunicada',hito:'Hoy'})
 for(let k of ['evol','dx'])o(k,2,{equipo:teams[0],pregunta:'Cambio de síntomas',hito:'Hoy'})
 }
 if(id===4){d('apoyo',{ambito:['Social','Familiar'],necesidad:'Se detecta dificultad',respuesta:'Apoyo ofrecido'});o('meta',1,{accion:'Revisar el objetivo',hito:'En la próxima consulta'})}
 if(s.b.pro){
 let t=s.tests[active];t.modo=t.modo||forms[0];if(id===4)t.ref='PRO-058'
 fields(active).forEach((i,j)=>t.items[i]=String(examples[active][j]))
 }
 dirty=true;render();$('notice').textContent='Ejemplo cargado. Revisa cada bloque o abre la vista de Reuma.'
}

function section(k){current=k;render();go('work')}
function tab(k){active=k;render();go('registro')}
function prune(){
 for(let k of blocks()){
 let b=s.b[k],z=b.o,ids=questions(k).map(q=>q.id)
 for(let j of Object.keys(b.d))if(!ids.includes(j)){delete b.d[j];delete s.invalid['b.'+k+'.d.'+j]}
 if(!needsFollow(z.tipo))delete z.accion
 if(!needsReview(z.tipo)){delete z.equipo;delete z.pregunta}
 if(!needsFollow(z.tipo)&&!needsReview(z.tipo))delete z.hito
 if(z.hito!=='Fecha concreta')delete z.fecha
 }
 if(s.plan==='Según el plan')s.motivo=''
}
function choose(){
 openModal('Elegir intervenciones','<p>Marca solo lo que se va a revisar en este contacto. Para conservar una intervención no realizada, indica «No revisado» dentro del bloque.</p><div class="grid selectset">'+catalog.map(k=>'<label class="nx-casilla"><input type="checkbox" value="'+k+'" '+(s.b[k]?'checked':'')+'>'+title(k)+'</label>').join('')+'</div>',act('close','Cancelar','secundario')+act('apply','Aplicar selección','principal'))
}
function apply(){
 const desired=[...document.querySelectorAll('.selectset input:checked')].map(x=>x.value)
 if(!desired.length){$('dialogMsg').textContent='Selecciona al menos una intervención.';return}
 const gone=blocks().filter(k=>!desired.includes(k))
 if(gone.length&&!confirm('Se retirarán estos bloques y sus respuestas: '+gone.map(title).join(', ')+'. ¿Continuar?'))return
 for(let k of gone){delete s.b[k];if(k==='pro')s.tests={};for(let x of Object.keys(s.invalid))if(x.startsWith('b.'+k+'.'))delete s.invalid[x]}
 const added=desired.filter(k=>!s.b[k]);for(let k of added)s.b[k]=newBlock()
 dirty=true;$('dlg').close();section(added[0]||(!s.b[current]?blocks()[0]:current))
}
function changeValue(k,v,btn){
 if(get(k)===v)return
 if(k==='situacion'){
 if(dirty&&!confirm('Cambiar la situación descarta las respuestas de este contacto. ¿Continuar?')){btn.value=s.situacion;return}
 s.situacion=v;s.identidad=s.plan=s.motivo='';s.tests={};s.invalid={};s.b={}
 for(let a of inVisit()?c[3]:['agenda'])s.b[a]=newBlock()
 current=blocks()[0];if(s.b.pro){active=['RAPID3','PsAID-12','BASFI','Constantes','ESSPRI'][id];s.tests[active]=fresh(active)}
 }
 if(k.endsWith('.estado')&&k.split('.').length===3&&v==='No revisado'){
 if(Object.keys(data(current)).length&&!confirm('Se descartarán los datos de este bloque. ¿Continuar?')){btn.value=get(k);return}
 s.b[current].o={}
 }
 if(k==='b.dx.d.medida'){delete data('dx').metodo;delete data('dx').repeticion;delete s.invalid['b.dx.d.repeticion']}
 set(k,v);dirty=true;prune();render(btn)
}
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
 case 'jump':$('dlg').close();if(s.b[k])section(k);else go(k);break
 case 'section':section(k);break
 case 'choose':choose();break
 case 'apply':apply();break
 case 'incident':if(!s.b.inc)s.b.inc=newBlock();dirty=true;section('inc');break
 case 'pick':changeValue(k,v,btn);break
 case 'multi':{
 let old=get(k)||[],excluded=['Ninguna referida','No explorada','Sin interferencia','No se puede contrastar','Sin tratamiento referido']
 let next=old.includes(v)?old.filter(a=>a!==v):excluded.includes(v)?[v]:[...old.filter(a=>!excluded.includes(a)),v]
 if(k.endsWith('.lineas')&&old.some(a=>!next.includes(a)&&Object.keys(data('tx')).some(j=>j.startsWith(a+'_')))&&!confirm('Se eliminarán las respuestas del tratamiento retirado. ¿Continuar?'))break
 changeValue(k,next,btn);break}
 case 'bulk':{
 let a=blocks().filter(x=>!out(x).tipo&&!problems(x).length&&!risk(x)&&s.b[x].estado==='Revisado'&&!['inc','coord','agenda'].includes(x))
 if(a.length){for(let x of a)out(x).tipo=resolutions[0];dirty=true;render(btn)}
 else openModal('Cierre por bloques','No hay bloques completos sin resultado que puedan cerrarse en conjunto. Las incidencias y comunicaciones se cierran individualmente.',act('close','Volver','principal'));break}
 case 'add':{const opts=menu().filter(k=>!keys().includes(k));openModal('Añadir una medición',opts.map(k=>act('extra:'+k,icon('add')+k+' · '+explain[k][0],'secundario')).join('')||'Todas las mediciones disponibles están seleccionadas.');break}
 case 'tab':tab(k);break
 case 'extra':$('dlg').close();s.tests[k]=fresh(k);dirty=true;tab(k);break
 case 'remove':if(confirm('¿Quitar esta medición y sus respuestas?')){delete s.tests[active];dirty=true;tab(keys()[0])}break
 case 'first':{let i=calc(active).missing[0];if($(i))$(i).focus();else document.querySelector('#registro .question button,#registro [data-key$="informe"]')?.focus();break}
  case 'history':openModal('ESSPRI ya disponible', '<b>DEMO-058 · PRO-058 · 28/12/2026 · 08:40</b><p>Respondido por el paciente sin ayuda · Últimas dos semanas · Asociado a la misma ficha DEMO-058.</p>'+strip('Sequedad 6 · Fatiga 5 · Dolor 4 · ESSPRI 5 / 10')+'<p>Comprueba paciente, versión, periodo y procedencia. Vincular mantiene la referencia al original. Si necesitas otra medición, registra por qué.</p>'+sel('razonRepetir','Motivo para repetir',['Cambio referido','Revisión solicitada','Respuesta previa dudosa','Versión no comparable']),act('repeat','Repetir con motivo','secundario')+act('link','Comprobado · Vincular','principal'));break
 case 'repeat':if(!s.razonRepetir){$('dialogMsg').textContent='Elige el motivo para repetir.';break}
 if(linked())s.tests.ESSPRI=fresh('ESSPRI')
 s.tests.ESSPRI.repetir=s.razonRepetir;$('dlg').close();dirty=true;tab('ESSPRI');break
 case 'link':if(s.identidad!=='Comprobada'){$('dialogMsg').textContent='Comprueba primero la identidad en el contacto.';break}
 if(calc('ESSPRI').n&&!confirm('Se descartarán las respuestas de este borrador. ¿Vincular el original?'))break
 s.tests.ESSPRI={...fresh('ESSPRI'),ref:'PRO-058',modo:forms[0],items:{esspriSequedad:'6',esspriFatiga:'5',esspriDolor:'4'}};$('dlg').close();dirty=true;tab('ESSPRI');break
 case 'unlink':s.tests.ESSPRI=fresh('ESSPRI');dirty=true;tab('ESSPRI');break

 }
})
document.addEventListener('input',ev=>{
 let el=ev.target,k=el.dataset.key;if(!k||el.tagName==='SELECT')return
 dirty=true;set(k,el.value)
 if(el.type==='number'){
 if(k.startsWith('tests.'))s.tests[active].invalid[el.id]=!el.validity.valid
 else s.invalid[k]=!el.validity.valid
 el.setAttribute('aria-invalid',!el.validity.valid)
 }
 update()
})
document.addEventListener('change',ev=>{
 let el=ev.target,k=el.dataset.key
 if(el.id==='case'){if(sure())init(Number(el.value));else el.value=id;return}
 if(!k||el.tagName!=='SELECT')return
 if(k==='razonRepetir'){s.razonRepetir=el.value;return}
 if(k.startsWith('tests.')){set(k,el.value);dirty=true;update();return}
 changeValue(k,el.value,el)
})
$('case').innerHTML=paths.map((r,j)=>option(String(j),r[0]+' · '+patients[j][1],'' )).join('');$('iconuser').innerHTML=icon('user');init(0)
