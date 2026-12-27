const $=s=>document.getElementById(s);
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
const casos=[
 ['046','APs','aps','Mérida','REU-046','Tratamiento D','Inicio compartido','Paciente y cuidadora practican con el mismo dispositivo. Valora a cada uno por separado.'],
 ['014','AR','ar','Cáceres','REU-014-B','Tratamiento E','Refuerzo de técnica','Se recupera una cita de refuerzo. Comprueba qué ha cambiado desde la formación anterior.'],
 ['032','EspA axial','espa','Mérida','','','Llamada de refuerzo','Comprueba la comprensión por teléfono. La práctica queda por observar.'],
 ['025','APs','aps','Badajoz','REU-025','Tratamiento C','Formación aplazada','Aún no se ha impartido la formación. Acuerda quién retomará la cita.'],
 ['058','LES','les','Badajoz','','','Autocuidados','Resuelve dudas de autocuidado sin abrir una técnica de administración.'],
 ['071','Sjögren','sjogren','Cáceres','','','Reevaluación','Revisa con la persona cuidadora qué contenidos puede explicar y cuáles necesitan apoyo.']
]
$('iconuser').innerHTML=icon('user')
document.querySelectorAll('[data-ic]').forEach(x=>x.innerHTML=icon(x.dataset.ic))
let all=false
function find(){
 let q=$('patientId').value.trim().toUpperCase()
 let list=casos.map(([n,d,,,r,,title],i)=>!('DEMO-'+n).includes(q)?'':'<button onclick="parent.abrir('+i+')"><span><b>DEMO-'+n+' · '+d+'</b><br>'+title+(r?' · '+r:'')+'</span>'+icon('arrow')+'</button>').join('')
 $('results').innerHTML=(!all&&!q)?'Prueba con 046 para ver una formación compartida.':list?'<b>Casos de educación y técnica</b>'+list:'No hay coincidencias. Utiliza solo CIP de prueba.'
}
$('csvBtn').onclick=()=>{all=true;$('patientId').value='';find();$('patientId').focus();$('csvBtn').innerText='Mostrar todos los casos'}
$('patientId').oninput=find;find()
