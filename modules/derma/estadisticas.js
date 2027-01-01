import {lineas10,vigentes10,nombres10} from './cohorte.js';
// DRET-UX-09C · Cohorte de demostración 2026. Solo agregados en la descarga.
// Se conservan los filtros del contenedor mientras dure la pantalla en memoria.
const estados = new WeakMap();
const fmtDate = date => date.split('-').reverse().join('/');
const texto = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"','&quot;');

export function montarEstadisticas(container, patients, abrirPaciente) {
  const filtro = estados.get(container) || {dx:'', sex:'', age:'', listado:false};
  estados.set(container, filtro);
  const {html, rows, list} = representar(patients, filtro);
  container.innerHTML = html;
  const root = container.querySelector('.d09-st');
  const repintar = selector => {
    montarEstadisticas(container, patients, abrirPaciente);
    container.querySelector(selector)?.focus({preventScroll:true});
  };
  root.querySelectorAll('select[data-filtro]').forEach(control => {
    control.addEventListener('change', () => {
      filtro[control.dataset.filtro] = control.value;
      repintar('#' + control.id);
    });
  });
  root.querySelector('[data-limpiar]').addEventListener('click', () => {
    Object.assign(filtro, {dx:'', sex:'', age:''});
    repintar('[data-limpiar]');
  });
  root.querySelector('[data-csv]').addEventListener('click', () => {
    if (list.length) stCSV(rows);
  });
  const detalles = root.querySelector('details');
  if (detalles) {
    detalles.open = filtro.listado;
    detalles.addEventListener('toggle', () => {
      if (container.contains(detalles)) filtro.listado = detalles.open;
    });
    detalles.querySelectorAll('[data-paciente]').forEach(boton => {
      boton.addEventListener('click', () => {
        filtro.listado = true;
        abrirPaciente(list[Number(boton.dataset.paciente)].id);
      });
    });
  }
}

function stCSV(rows) {
  const csv=rows.map(row=>row.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(';')).join('\r\n');
  const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='DermaNEXus_2026_agregado_demo.csv';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function representar(patients, f) {
  const last=p=>p.visits.at(-1), age=p=>p.age<18?'<18':p.age<40?'18–39':p.age<65?'40–64':'65 o más';
  const list=patients.filter(p=>(!f.dx||p.dx===f.dx)&&(!f.sex||p.sex===f.sex)&&(!f.age||age(p)===f.age));
  const all=list.flatMap(p=>p.visits),n=list.length;
  const months='Ene Feb Mar Abr May Jun Jul Ago Sep Oct Nov Dic'.split(' ').map((name,i)=>{
    const acts=all.filter(v=>Number(v.date.slice(5,7))===i+1);
    const first=acts.filter(v=>v.type==='Primera').length;
    return [name,first,acts.length-first];
  });
  const firsts=months.reduce((a,m)=>a+m[1],0), peak=Math.max(1,...months.map(m=>m[1]+m[2]));
  const fam=Object.create(null);
  for(const p of list){
    const familias=new Set(vigentes10(last(p)).map(t=>t.family||'Familia sin registrar'));
    if(!familias.size)familias.add('Sin fármaco consignado');
    for(const k of familias)fam[k]=(fam[k]||0)+1;
  }
  const drugs=Object.entries(fam).sort((a,b)=>b[1]-a[1]);
  const dxs=['PsO','HS'].map(k=>[k,list.filter(p=>p.dx===k)]);
  const pct=(a,b)=>b?Math.round(a*100/b)+' %':'—';
  const decimal=x=>x.toLocaleString('es-ES',{maximumFractionDigits:1});
  const measures=dxs.filter(([k])=>!f.dx||k===f.dx).map(([k,a])=>[k==='PsO'?'PASI · PsO':'IHS4 · HS',a,'score']);
  measures.push(['DLQI',list,'dlqi']);
  const metrics=measures.map(([title,a,key])=>{
    const values=a.map(p=>last(p)[key]).filter(Number.isFinite);
    return [title,values.length,a.length,values.length?decimal(values.reduce((t,v)=>t+v,0)/values.length):'—'];
  });
  const rows=[['Dermatología · DEMO 2026',f.dx||'Todas',f.sex||'Ambos sexos',f.age||'Todas las edades'],['Pacientes',n],['Visitas',all.length],...dxs.map(([k,a])=>[k,a.length]),['Mes','Primera visita','Seguimiento'],...months,['Familia','Pacientes'],...drugs,['Índice','Con dato','Pacientes','Media'],...metrics];
  const select=(key,label,values)=>`<label>${label}<select id="st-${key}" data-filtro="${key}">${values.map((v,i)=>`<option value="${i?texto(v):''}" ${v===f[key]?'selected':''}>${texto(v)}</option>`).join('')}</select></label>`;
  const dot=color=>`<i style="background:var(--${color})"></i>`;
  const ps=dxs[0][1].length;
  const html = `<div class="d09-st">
<style>
.d09-st {
  --ink:var(--nx-color-texto,#1f2430);
  --muted:var(--nx-color-texto-suave,#5a6272);
  --purple:var(--nx-color-principal,#3c107c);
  --coral:var(--nx-color-derma-texto,#c2361f);
  --line:var(--nx-color-borde,#d6dae2);
  --soft:var(--nx-color-fondo,#f6f7f9);
  line-height:1.48;
}
.d09-st *{box-sizing:border-box}
.d09-st .card{padding:20px;background:white;border:1px solid var(--line);border-radius:14px;min-width:0}
.d09-st .btn{display:inline-flex;gap:9px;justify-content:center;align-items:center;color:var(--purple);font:inherit;font-weight:650;cursor:pointer;border:1px solid var(--line);border-radius:8px;background:white;padding:9px 13px}
.d09-st .btn:hover{background:#f2ecfa}
.d09-st .btn.primary{background:var(--purple);color:white;border-color:var(--purple)}
.d09-st .btn.primary:hover{background:#562398}
.d09-st .btn:disabled{opacity:.55;cursor:not-allowed}
.d09-st :is(button,select,summary):focus-visible{outline:3px solid var(--purple);outline-offset:3px}
.d09-st .bar select{width:100%;cursor:pointer}
.d09-st details{overflow:auto}
.d09-st .card table{table-layout:auto}
.d09-st .card td{overflow-wrap:anywhere}
.d09-st .month{min-width:0}
@media(max-width:680px){.d09-st .group>.card{overflow:auto}.d09-st .graph{min-width:360px}.d09-st details table{min-width:660px}.d09-st .nums .card{overflow-wrap:anywhere}}
.d09-st{display:grid;gap:16px;min-width:0;font-variant-numeric:tabular-nums;color:var(--ink);font-size:14px}
.d09-st .bar,.d09-st .key,.d09-st .duo,.d09-st .leg,.d09-st .dist{display:flex;align-items:center;gap:12px}
.d09-st .bar{flex-wrap:wrap;align-items:end}
.d09-st .bar label{display:grid;gap:5px;font-size:13px;font-weight:600;flex:1}
.d09-st select{font:inherit;font-weight:500;min-height:38px;min-width:120px;padding:6px 12px;border:1px solid #bbc1ce;border-radius:8px;color:var(--ink);background:white}
.d09-st .bar .btn{min-height:38px;font-size:13px}
.d09-st .nums,.d09-st .group,.d09-st .half{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
.d09-st .group{grid-template-columns:minmax(0,1.8fr) minmax(270px,1fr)}
.d09-st .half{grid-template-columns:repeat(2,minmax(0,1fr))}
.d09-st .nums .card{padding:16px 18px}
.d09-st .nums b,.d09-st .ring b{display:block;font-size:30px;letter-spacing:-.04em;line-height:1.16;margin-top:3px}
.d09-st .nums span{font-weight:550;color:var(--muted)}
.d09-st h3{margin:0;font-size:17px}
.d09-st .leg,.d09-st .key,.d09-st .sub,.d09-st .ring{font-size:13px;color:var(--muted)}
.d09-st .sub{margin:6px 0 16px;line-height:1.4}
.d09-st i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px}
.d09-st .leg,.d09-st .duo{justify-content:space-between}
.d09-st .duo{flex-wrap:wrap}
.d09-st .graph{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:4px;text-align:center;margin-top:19px;background:repeating-linear-gradient(to top,transparent 0 39px,var(--line) 39px 40px);background-size:100% 160px;background-repeat:no-repeat}
.d09-st .month{display:flex;flex-direction:column;justify-content:end;align-items:center;font-size:12px;color:var(--muted);height:188px}
.d09-st .month b{margin-bottom:5px;color:var(--ink)}
.d09-st .month span{width:63%;max-width:31px;border-radius:5px 5px 0 0}
.d09-st .month div{width:100%;height:28px;border-top:1px solid var(--line);padding-top:8px}
.d09-st .ring{display:grid;place-items:center;justify-content:center;align-content:center;border-radius:50%;width:132px;height:132px;margin:12px auto;text-align:center;background:radial-gradient(closest-side,white 71%,transparent 72%),conic-gradient(var(--coral) var(--share),var(--purple) 0)}
.d09-st .ring b{font-size:25px;color:var(--ink)}
.d09-st .leg{margin-top:8px}
.d09-st .leg b{color:var(--ink)}
.d09-st .track{border-radius:8px;height:8px;background:var(--soft);margin:7px 0 12px}
.d09-st .track div{height:100%;background:var(--purple);border-radius:8px}
.d09-st table{border-collapse:collapse;width:100%;font-size:13px}
.d09-st :is(th,td){padding:11px 6px;border-bottom:1px solid var(--line);text-align:right}
.d09-st :is(th,td):first-child{text-align:left;padding-left:0}
.d09-st th{font-weight:550;color:var(--muted)}
.d09-st summary{font-weight:650;font-size:16px;cursor:pointer}
.d09-st details[open] summary{margin-bottom:12px}
.d09-st .link{border:0;background:none;color:var(--purple);font:inherit;font-weight:600;cursor:pointer;padding:4px 0;text-decoration:underline}
@media(max-width:1100px){.d09-st .group,.d09-st .half{grid-template-columns:1fr}.d09-st .nums{grid-template-columns:1fr 1fr}.d09-st details{overflow:auto}}
</style>
<div class="card bar">
${select('dx','Patología',['Todas','PsO','HS'])}
${select('sex','Sexo',['Todos','Mujer','Hombre'])}
${select('age','Edad en años',['Todas','<18','18–39','40–64','65 o más'])}
<button type="button" class="btn" data-limpiar>Limpiar filtros</button>
<button type="button" class="btn primary" data-csv ${!n?'disabled':''}>Descargar CSV agregado</button>
</div>
<div class="nums" aria-live="polite">${[['Pacientes únicos',n],['Visitas en 2026',all.length],['Primeras visitas',firsts],['Seguimientos',all.length-firsts]].map(([k,v])=>`<div class="card"><span>${k}</span><b>${v}</b></div>`).join('')}</div>
${!n?'<div class="card">No hay pacientes con estos filtros. Prueba otra selección.</div>':`
<div class="group">
<section class="card"><div class="duo"><h3>Visitas por mes</h3><div class="key"><span>${dot('coral')}Primera visita</span><span>${dot('purple')}Seguimiento</span></div></div>
<div class="graph">${months.map(([name,a,b])=>`<div class="month" title="${name} · ${a} primeras y ${b} seguimientos" aria-label="${name}, ${a} primeras y ${b} seguimientos"><b>${a+b}</b><span style="height:${132*(a+b)/peak}px;background:linear-gradient(to top,var(--coral) ${100*a/(a+b||1)}%,var(--purple) 0)"></span><div>${name}</div></div>`).join('')}</div>
</section>
<section class="card"><h3>Pacientes por patología</h3><div class="ring" style="--share:${100*ps/n}%"><b>${n}</b>pacientes</div>
${dxs.map(([k,a],i)=>`<div class="leg"><span>${dot(i?'purple':'coral')}${i?'Hidradenitis':'Psoriasis'}</span><b>${a.length} · ${pct(a.length,n)}</b></div>`).join('')}</section>
</div>
<div class="half">
<section class="card"><h3>Actividad y calidad de vida</h3><p class="sub">Última visita de cada paciente. La media incluye solo valores registrados.</p><table><thead><tr><th>Índice</th><th>Con dato</th><th>Sin dato</th><th>Media</th></tr></thead><tbody>${metrics.map(([k,a,b,m])=>`<tr><td><strong>${k}</strong></td><td>${a} de ${b}</td><td>${b-a}</td><td><strong>${m}</strong></td></tr>`).join('')}</tbody></table></section>
<section class="card"><h3>Tratamiento por familia</h3><p class="sub">Pacientes con tratamiento vigente en su última visita. Cada persona cuenta una vez por familia y puede figurar en varias.</p>
${drugs.map(([k,v])=>`<div class="leg"><span>${texto(k)}</span><b>${v} · ${pct(v,n)}</b></div><div class="track"><div style="width:${100*v/n}%;${k==='Sin fármaco consignado'?'background:var(--muted)':''}"></div></div>`).join('')}</section></div>
<details class="card"><summary>Ver pacientes de la selección (${n})</summary><table><thead><tr><th>Paciente</th><th>Patología</th><th>Última visita</th><th>Visitas</th><th>Actividad</th><th>DLQI</th><th>Tratamiento</th></tr></thead><tbody>${list.map((p,i)=>`<tr><td><button type="button" class="link" data-paciente="${i}">${texto(p.id)}</button></td><td>${texto(p.dx)}</td><td>${texto(fmtDate(last(p).date))}</td><td>${p.visits.length}</td><td>${p.dx==='PsO'?'PASI':'IHS4'} ${last(p).score==null?'—':decimal(last(p).score)}</td><td>${texto(last(p).dlqi??'—')}</td><td>${texto(nombres10(last(p))||'Sin consignar')}</td></tr>`).join('')}</tbody></table></details>`}
</div>`;
  return {html, rows, list};
}
