import {lineas10,vigentes10,nombres10} from './cohorte.js';
// DRET-UX-09. Las visitas sintéticas cerradas llegan en orden cronológico.
// La misma proyección se muestra en la vista rápida y el panel.
const esc = value => String(value ?? '—').replace(/[&<>"']/g, c =>
    ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
const fecha = value => value ? esc(value.split('-').reverse().join('/')) : '—';
const numero = value => typeof value === 'number' ? value.toLocaleString('es-ES') : esc(value);
const indice = p => p.dx === 'HS' ? 'IHS4' : 'PASI';
const titulo = (icon, text) => '<h2><i class="fas fa-' + icon + '" aria-hidden="true"></i>' + text + '</h2>';
const valor = (v, k) => k.startsWith('hssq') ? v?.hssq?.[Number(k.slice(-1))] : v?.[k];

function resumen(p) {
    const visitas = p.visits, actual = visitas.at(-1), anterior = visitas.at(-2);
    const hs = p.dx === 'HS';
    const indicadores = [
        ['score', indice(p)],
        ...(hs ? [['hurley','Hurley'], ['hssq0','Dolor · HSSQ',' / 10']] : [['bsa','BSA',' %'], ['pga','PGA']]),
        ['dlqi','DLQI',' / 30'],
    ];
    const tarjetas = indicadores.map(([k, nombre, unidad = '']) => {
        const dato = valor(actual,k), previo = valor(anterior,k);
        let pie = !anterior ? 'Sin visita anterior' : previo == null ? 'Anterior sin dato' : 'Anterior · ' + numero(previo) + unidad;
        if (dato == null) {
            const ultima = visitas.slice(0,-1).reverse().find(v => valor(v,k) != null);
            pie = ultima ? 'Último · ' + numero(valor(ultima,k)) + unidad + ' (' + fecha(ultima.date) + ')' : 'Sin medición';
        }
        return '<article><h3>' + nombre + '</h3><b>' + numero(dato) + (dato == null ? '' : unidad) +
            '</b><small>' + pie + '</small></article>';
    });
    return '<div class="d09-row"><strong>' + esc(p.sex) + ' · ' + esc(p.age) + ' años</strong><span class="d09-dx">' +
        (hs ? 'Hidradenitis supurativa' : 'Psoriasis') + '</span></div>' +
        '<div class="d09-row"><b>Última visita · ' + fecha(actual.date) + '</b><span>' + esc(actual.type) +
        (anterior ? ' · Anterior ' + fecha(anterior.date) : '') + '</span></div><div class="d09-metrics">' + tarjetas.join('') + '</div>';
}

function detalleLinea(t) {
    return '<strong>'+esc(t.drug)+'</strong> · '+esc(t.family)+'<br>Inicio · '+fecha(t.started)+
        ' · '+esc(t.decision)+(t.pauta?' · '+esc(t.pauta):'');
}
function tratamiento(v) {
    const lineas=vigentes10(v);
    return '<section class="d09-card">'+titulo('pills','Tratamiento vigente en la visita')+
        (lineas.map(t=>'<p>'+detalleLinea(t)+'</p>').join('') || '<p>Sin tratamiento vigente documentado</p>')+
        lineas10(v).filter(t=>t.decision==='Suspender').map(t=>'<p>Suspensión · '+esc(t.drug)+'</p>').join('')+'</section>';
}
export function fichaRapida(p) {
    const v = p.visits.at(-1);
    return '<div class="d09 d09-quick">' + resumen(p) + '<div class="d09-cols"><section class="d09-card">' +
        titulo('notes-medical','Resumen clínico') + '<strong>' + esc(v.note) + '</strong><p>' + esc(v.zones) + '</p><p>' +
        (p.dx === 'HS' ? 'Ecografía · ' + esc(v.eco || 'Sin dato en esta visita') : 'PURE-4 · ' + numero(v.pure)) +
        '</p></section>' + tratamiento(v) + '</div><small>' + p.visits.length +
        (p.visits.length > 1 ? ' visitas registradas' : ' visita registrada') + '</small></div>';
}

function detalle(p,v,i) {
    const sintomas = ['Dolor','Prurito','Olor','Supuración'];
    return '<details data-acto="' + i + '"><summary><b>' + fecha(v.date) + '</b><span>' + esc(v.type) +
        '</span><span>' + indice(p) + ' ' + numero(v.score) + '</span><span>DLQI ' + numero(v.dlqi) +
        '</span><span>' + esc(nombres10(v) || 'Sin dato') + '</span></summary><div class="d09-detail"><b>' + esc(v.note) +
        '</b><br>Localización · ' + esc(v.zones) + '<br>' +
        (p.dx === 'HS' ? 'Hurley · ' + numero(v.hurley) + '<br>HSSQ · ' +
            (v.hssq ? sintomas.map((s,j) => s + ' ' + numero(v.hssq[j])).join(' · ') : 'Sin dato') +
            (v.eco ? '<br>Ecografía · ' + esc(v.eco) : '') + (v.surgery ? '<br>Cirugía · ' + esc(v.surgery) : '') :
            'BSA (%) · ' + numero(v.bsa) + ' &nbsp; PGA · ' + numero(v.pga) + ' &nbsp; PURE-4 · ' + numero(v.pure)) +
        lineas10(v).map(t=>'<br>'+detalleLinea(t)).join('') + '</div></details>';
}

function eventos(visitas) {
    return visitas.map((v,i) => {
        const cambios = [
            ...lineas10(v).filter(t=>t.decision && t.decision!=='Mantener').map(t=>esc(t.decision)+' · '+esc(t.drug)),
            v.eco && 'Ecografía · ' + esc(v.eco),
            v.surgery && esc(v.surgery)
        ].filter(Boolean);
        return cambios.length ? '<div class="d09-event"><button type="button" data-abrir="' + i + '">' +
            fecha(v.date) + '</button> · ' + cambios.join(' · ') + '</div>' : '';
    }).reverse().join('') || 'Sin eventos documentados';
}

// Un punto por acto. Los huecos interrumpen la curva, nunca se interpolan.
function curva(visitas,k) {
    const valores = visitas.map(v => valor(v,k));
    const max = Math.max(2, Math.ceil(Math.max(...valores.filter(Number.isFinite))/2)*2);
    const x = i => visitas.length === 1 ? 238 : 46 + 392*i/(visitas.length-1);
    const y = t => 160 - 122*t/max;
    let svg = [0,max/2,max].map(t => '<path stroke="var(--nx-color-borde)" stroke-dasharray="4 4" d="M37 ' + y(t) +
        'H453"/><text x="27" y="' + (y(t)+4) + '" text-anchor="end">' + t + '</text>').join('');
    valores.forEach((v,i) => {
        const previo = valores[i-1];
        if (v != null && previo != null) svg += '<path stroke="currentColor" stroke-width="3" fill="none" d="M' +
            x(i-1) + ' ' + y(previo) + ' L' + x(i) + ' ' + y(v) + '"/>';
    });
    return svg + visitas.map((v,i) => {
        const t = valores[i], d = fecha(v.date);
        return '<g role="button" tabindex="0" aria-label="Ver visita ' + d + ' · ' + (t == null ? 'Sin dato' : numero(t)) +
            '" data-abrir="' + i + '"><rect x="' + (x(i)-24) + '" width="48" height="202" fill="transparent"/>' +
            '<text text-anchor="middle" x="' + x(i) + '" y="188">' + d.slice(0,5) + '</text>' +
            (t == null ? '<text x="' + x(i) + '" y="99" text-anchor="middle">Sin dato</text>' :
            '<circle cx="' + x(i) + '" cy="' + y(t) + '" r="5" stroke="currentColor" stroke-width="3" fill="white"/>' +
            '<text class="d09-val" x="' + x(i) + '" y="' + (y(t)-13) + '" text-anchor="middle">' + numero(t) + '</text>') +
            '</g>';
    }).join('');
}
function grafica(p, pro) {
    const hs = p.dx === 'HS';
    const opciones = pro ?
        {dlqi:'DLQI', ...(hs ? {hssq0:'Dolor',hssq1:'Prurito',hssq2:'Olor',hssq3:'Supuración'} : {pure:'PURE-4'})} :
        {score:indice(p), ...(hs ? {} : {bsa:'BSA (%)',pga:'PGA'})};
    const lista = Object.entries(opciones);
    const selector = lista.length === 1 ? '<strong>' + lista[0][1] + '</strong>' :
        '<select class="nx-campo__control" aria-label="' + (pro ? 'Cuestionario' : 'Índice') + '">' +
        lista.map(([clave,nombre]) => '<option value="' + clave + '">' + nombre + '</option>').join('') + '</select>';
    return '<section class="d09-card d09-chart"><div class="d09-row"><h2>' +
        (pro ? 'Calidad de vida y PRO' : 'Actividad clínica') + '</h2>' + selector +
        '</div><svg viewBox="0 0 480 202">' + curva(p.visits,lista[0][0]) +
        '</svg><small>Visitas de 2026 · Selecciona una fecha para ver el detalle</small></section>';
}

export function montarPanel(container,p) {
    const visitas = p.visits;
    container.innerHTML = '<div class="d09">' + resumen(p) + '<div class="d09-cols">' +
        grafica(p,false) + grafica(p,true) + '</div><div class="d09-cols">' + tratamiento(visitas.at(-1)) +
        '<section class="d09-card">' + titulo('clock-rotate-left','Tratamientos y eventos') + eventos(visitas) +
        '</section></div><section class="d09-card d09-hist">' + titulo('clipboard-list','Historial de visitas · ' + visitas.length) +
        visitas.map((v,i) => detalle(p,v,i)).reverse().join('') + '</section></div>';
    const root = container.firstElementChild;
    root.addEventListener('change', e => {
        const select = e.target.closest('.d09-chart select');
        if (select) select.closest('section').querySelector('svg').innerHTML = curva(visitas,select.value);
    });
    const abrir = e => {
        const boton = e.target.closest('[data-abrir]');
        if (!boton || (e.type === 'keydown' && !boton.matches('g'))) return;
        e.preventDefault();
        const acto = root.querySelector('[data-acto="' + Number(boton.dataset.abrir) + '"]');
        if (!acto) return;
        acto.open = true;
        acto.scrollIntoView({block:'center'});
        acto.querySelector('summary').focus({preventScroll:true});
    };
    root.addEventListener('click', abrir);
    root.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') abrir(e);
    });
}
