// ART-03 · Un único dibujo para primera visita y seguimiento. Coordenadas del paciente.
(function(root) {
'use strict';
const svg=document.getElementById('humanBodySvg');
if(!svg)return;
const extra=root.HubTools.reumaR17.art03Extra;
const caja=svg.closest('.homunculus-container');
const dxActual=()=>document.getElementById('diagnosticoPrimario')?.value || '';
const names={atm:'Temporomandibular',ec:'Esternoclavicular',ac:'Acromioclavicular',hombro:'Hombro',codo:'Codo',muneca:'Muñeca',cadera:'Cadera',rodilla:'Rodilla',tobillo:'Tobillo',mediotarsiana:'Mediotarsiana'};
const cuerpo=[['atm',122,57],['ec',138,109],['ac',93,105],['hombro',75,124],['codo',53,217],['muneca',30,294],['cadera',115,292],['rodilla',112,432],['tobillo',108,560]];
const dedos=['','pulgar','índice','medio','anular','meñique'];
const mano=[[1,236,237,251,204,null,179],[2,183,184,184,133,100,77],[3,142,179,142,119,84,59],[4,102,187,101,136,104,80],[5,65,200,60,159,134,112]];
const pie=[[1,222,381,420,469],[2,179,387,420,466],[3,142,399,430,472],[4,108,414,443,483],[5,76,433,460,497]];
const defs=`<defs>
<linearGradient id="artPiel" x1="0" x2="1" y1=".1" y2=".26">
 <stop stop-color="#b5cdd9"/><stop offset=".18" stop-color="#e1ecf3"/><stop offset=".47" stop-color="#f2f7fa"/><stop offset=".8" stop-color="#dceaf2"/><stop offset="1" stop-color="#abc7d6"/>
</linearGradient>
<linearGradient id="artLuz" x1="0" y1="0" x2="0" y2="1">
 <stop stop-color="#ffffff" stop-opacity=".85"/><stop offset="1" stop-color="#88a9bc" stop-opacity=".22"/>
</linearGradient>
<linearGradient id="artFade" x1="0" y1="0" x2="0" y2="1">
 <stop offset=".84" stop-color="white"/><stop offset="1" stop-color="black"/>
</linearGradient>
<mask id="artManoMask"><rect width="300" height="319" fill="url(#artFade)"/></mask>
<pattern id="doubleMarkPattern" patternUnits="userSpaceOnUse" width="9" height="9" patternTransform="rotate(42)">
<rect width="9" height="9" fill="var(--nx-color-nad)"/><rect width="4.5" height="9" fill="var(--nx-color-nat)"/></pattern>
</defs>`;
const hand=`<g mask="url(#artManoMask)" class="art-anatomia">
 <path class="art-piel" d="M92 320 C94 288 65 269 56 220 Q51 201 51 176 L45 118 C43 95 69 92 72 114 L81 165 Q85 176 86 158 L85 84 C85 60 113 58 116 80 L122 150 Q124 159 126 146 L126 63 C126 36 157 36 158 60 L161 145 Q163 158 166 144 L169 80 C170 54 199 55 200 79 L199 163 Q199 190 194 216 C218 206 222 182 239 168 C254 153 276 166 267 185 L248 224 Q239 265 204 283 Q187 291 187 320Z"/>
 <path fill="url(#artLuz)" d="M59 199 Q115 163 194 177 Q188 202 189 222 Q144 234 155 297 L103 300 Q109 272 59 199Z"/>
 <path fill="#9bbacb" opacity=".38" d="M193 215 Q167 247 195 284 Q176 291 168 301 Q144 254 193 215"/>
 <path class="art-pliegue" d="M72 209 Q120 192 172 206 M79 221 Q129 218 164 247 M195 217 Q151 227 169 288 M91 284 Q126 296 172 285 M98 294 Q126 303 177 296"/>
 ${mano.map(([n,x,y,u,v,w,z])=>`<path class="art-tendon" d="M${n===1?258:u} ${z} L${u} ${v} L${x} ${y} Q${x} ${y+26} ${179-14*n} 285"/>
 <path class="art-pliegue" d="M${u-9} ${v+1} q9 4 18 0 ${w?'M'+(u-8)+' '+w+' q8 4 16 0':''}"/>`).join('')}
</g>`;
const foot=`<g class="art-anatomia">
 <path class="art-piel" d="M87 522 Q65 494 61 441 C58 417 79 409 89 433 L94 450 L92 420 C89 398 110 390 120 406 L126 431 L126 400 C127 380 150 377 156 395 L161 424 L162 392 C163 364 194 364 195 386 L197 415 L200 379 C202 345 239 348 243 374 Q244 401 239 425 Q250 461 224 500 Q202 531 195 573 C190 621 118 618 112 577 Q107 547 87 522Z"/>
 <path fill="url(#artLuz)" d="M87 481 Q169 442 234 455 C226 492 184 529 182 565 Q151 607 119 574 Q116 534 87 481"/>
 ${pie.map(([n,x,y,v,z])=>`<path class="art-tendon" d="M${x} ${y}V${z} Q${x} 506 ${178-n*9} 578"/>
 <path class="art-pliegue" d="M${x-10} ${v}q10 5 20 0"/>`).join('')}
 <path class="art-pliegue" d="M104 554 Q133 534 192 549 M108 563 Q144 549 187 558"/>
</g>`;
function lado(der){
 const fem=der?'derecha':'izquierda',mas=der?'derecho':'izquierdo';
 const X=x=>der?x:920-x;
 const puntos=[];
 const rotulo=(x,y,t,c='art-titulo')=>`<text class="${c}" x="${X(x)}" y="${y}" text-anchor="middle">${t}</text>`;
 const punto=(id,x,y,label,dact=false)=>{
  const tipo=dact?'dactylitis':'articulation';
  const cls=(extra.includes(id)?' art-extra':'')+(id.startsWith('cadera-')?' art-hip':'');
  puntos.push(`<circle class="body-region${cls}" data-region-id="${id}" data-type="${tipo}" aria-label="${label}" cx="${X(x)}" cy="${y}" r="${dact?11:10}"><title>${label}</title></circle>`);
 };
 for(const [id,x,y] of cuerpo){
  const suf=['hombro','codo','tobillo'].includes(id)?mas:fem;
  punto(id+'-'+suf,x+310,y,names[id]+' '+suf);
 }
 const fondo=`<g transform="${der?'translate(0 0)':'translate(920 0) scale(-1 1)'}">${hand}<g class="art-foot">${foot}</g></g>`;
 let rotulos=rotulo(150,20,'Mano '+fem)+`<g class="art-foot">${rotulo(150,339,'Pie '+mas)}</g>`;
 for(const [n,x,y,u,v,w,z] of mano){
  const desc=dedos[n]+' · mano '+fem;
  punto('mcf'+n+'-'+fem,x,y,'MCF '+n+' · '+desc);
  punto('ifp'+n+'-'+fem,u,v,(n===1?'IF':'IFP '+n)+' · '+desc);
  if(w)punto('ifd'+n+'-'+fem,u,w,'IFD '+n+' · '+desc);
  punto('dactilitis-dedo'+n+'-mano-'+fem,n===1?254:u,z,'Dactilitis · '+desc,true);
  rotulos+=rotulo(n===1?254:u,z-20,n===1?'P':n,'art-num');
 }
 for(const [n,x,y,v,z] of pie){
  const desc=n+' · pie '+mas;
  punto('mtf'+n+'-'+fem,x,z,'MTF '+desc);
  punto('ifpie'+n+'-'+fem,x,v,'IF '+desc);
  punto('dactilitis-dedo'+n+'-pie-'+mas,x,y,'Dactilitis · dedo '+desc,true);
  rotulos+='<g class="art-foot">'+rotulo(x,y-(n===1?29:23),n,'art-num')+'</g>';
 }
 punto('mediotarsiana-'+fem,152,539,'Mediotarsiana '+fem);
 return fondo+rotulos+puntos.join('');
}
const art = `<svg xmlns="http://www.w3.org/2000/svg">${defs}<g transform="translate(310 0)">${root.Art03Cuerpo}</g>${lado(true)}${lado(false)}</svg>`;
const dibujo=new DOMParser().parseFromString(art,'image/svg+xml');
if(dibujo.querySelector('parsererror')) throw Error('Error al leer la ilustración articular');
svg.replaceChildren(...Array.from(dibujo.documentElement.children,e=>document.importNode(e,true)));
const registros=Array.from(svg.querySelectorAll('.body-region'));
const claves=new Set(registros.map(p=>p.dataset.regionId));
if(claves.size!==88 || !extra.every(k=>claves.has(k)))throw Error('Mapa articular incompleto o duplicado.');
const leyenda=caja.querySelector('.art-ayuda');
const aviso=()=>caja.dataset.modo==='dactilitis'?'Selecciona los dedos afectados':caja.dataset.modo==='nat' && caja.dataset.dx==='aps'?'Las caderas solo cuentan en dolor':'Vista frontal · lados del paciente';
const reset=()=>{leyenda.textContent=aviso()};
function actualizar(dx=caja.dataset.dx||dxActual(),mode=caja.dataset.modo||'nad'){
 caja.dataset.dx=dx;
 caja.dataset.modo=mode;
 const aps=dx==='aps',dact=dx==='espa'||aps;
 caja.querySelector('.art-nad').textContent=aps?'NAD68':'NAD28';
 caja.querySelector('.art-nat').textContent=aps?'NAT66':'NAT28';
 for(const btn of caja.querySelectorAll('[data-mode]'))btn.setAttribute('aria-pressed',String(btn.dataset.mode===mode));
 for(const pt of registros){
  const esD=pt.dataset.type==='dactylitis';
  const visible=esD?dact:aps||!pt.classList.contains('art-extra');
  const activo=visible && (mode==='dactilitis')===esD && !(mode==='nat'&&pt.classList.contains('art-hip'));
  pt.style.display=visible?'':'none';
  pt.setAttribute('aria-disabled',String(!activo));
  pt.setAttribute('tabindex',activo?'0':'-1');
 }
 reset();
}
for(const pt of registros){
 const describir=()=>{leyenda.textContent=pt.getAttribute('aria-label')};
 pt.setAttribute('role','button');
 pt.addEventListener('mouseenter',describir);
 pt.addEventListener('mouseleave',reset);
 pt.addEventListener('focus',describir);
 pt.addEventListener('blur',reset);
 pt.addEventListener('keydown',e=>{
  if((e.key===' '||e.key==='Enter') && pt.getAttribute('aria-disabled')==='false'){
   e.preventDefault();if(!e.repeat)pt.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
  }
 });
}
function mostrarMarcas(){
 for(const pt of registros){
  const marcas=['nad','nat','dactilitis'].filter(m=>pt.classList.contains('marked-'+m));
  pt.setAttribute('aria-pressed',String(pt.classList.contains('double-marked-nad-nat') || marcas.includes(caja.dataset.modo)));
 }
}
new MutationObserver(mostrarMarcas).observe(svg,{attributes:true,subtree:true,attributeFilter:['class']});
root.Art03=Object.freeze({actualizar,extra});
actualizar();
})(globalThis);
