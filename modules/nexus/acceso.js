// Una presentación común. Cada módulo conserva sus controles y decide cuándo entrar.
const root = new URL('../../', import.meta.url);
const asset = path => new URL(path, root).href;
const names = {farmacia:'Farmacia Hospitalaria', reuma:'Reumatología', enfermeria:'Enfermería de Reumatología', derma:'Dermatología'};
const actions = {farmacia:'Farmacia', reuma:'Reuma', enfermeria:'Enfermería', derma:'Derma'};
function node(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
}
function sheet() {
    if (document.getElementById('nxAccesoCss')) return;
    const link = node('link');
    link.id = 'nxAccesoCss';
    link.rel = 'stylesheet';
    link.href = asset('css/nexus_acceso.css?v=bafe23b69044');
    document.head.append(link);
}
function label(field, text) {
    const l = node('label','na-label',text);
    l.htmlFor = field.id;
    return l;
}
function group(...children) {
    const box = node('div','na-group');
    box.append(...children);
    return box;
}
function mount(gate, key, heading, content, submit, help, extra) {
    sheet();
    const card = node('section','na-card');
    const brand = node('div','na-brand');
    const logo = node('img');
    logo.src = asset('assets/branding/nexus-home-lockup.png');
    logo.alt = 'NEXus';
    const center = node('strong',null,'Hospital Universitario de Badajoz');
    brand.append(logo,group(center,node('small',null,'Entorno de demostración')));
    const body = node('div','na-body');
    const head = node('header','na-head');
    heading.textContent = 'Iniciar sesión de trabajo';
    head.append(node('p','na-module',names[key]),heading);
    const back = node('a','na-back','← Volver a NEXus');
    back.href = asset('index.html');
    submit.textContent = 'Entrar en '+actions[key];
    submit.classList.add('na-enter');
    body.append(head,...content,help,submit);
    if (extra) body.append(extra);
    body.append(back);
    card.append(brand,body);
    gate.classList.add('na-gate');
    gate.dataset.espacio = key;
    gate.replaceChildren(card);
}
function fileButton(button, caption, detail) {
    button.className = 'na-file';
    const icon = node('span','na-icon');
    icon.setAttribute('aria-hidden','true');
    const title = node('strong',null,caption);
    const action = node('span','na-action','Elegir Excel');
    button.replaceChildren(icon,group(title,node('small',null,detail)),action);
    return file => {
        title.textContent = file?.name || caption;
        action.textContent = file ? 'Cambiar' : 'Elegir Excel';
    };
}
export function farmacia(p, namesList, actualizar, leerPlantilla) {
    const gate = p.dialogo;
    if (!gate.isConnected || gate.classList.contains('na-gate')) return;
    const download = gate.querySelector('a[download]');
    const change = p.boton.nextElementSibling?.matches('button') ? p.boton.nextElementSibling : null;
    const selector = p.selector.isConnected && !p.nombre.readOnly;
    const profile = group();
    if (selector) {
        profile.append(label(p.selector,'Profesional'),p.selector);
        const manual = group(label(p.nombre,'Nombre del profesional'),p.nombre);
        manual.hidden = true;
        const choose = node('button','na-link','Escribir mi nombre');
        choose.type = 'button';
        choose.onclick = () => {
            manual.hidden = !manual.hidden;
            choose.textContent = manual.hidden ? 'Escribir mi nombre' : 'Elegir de la lista';
            p.selector.disabled = !manual.hidden;
            p.nombre.value = '';
            p.selector.value = '';
            p.nombre.dispatchEvent(new Event('input'));
            (manual.hidden ? p.selector : p.nombre).focus();
        };
        profile.append(manual,choose);
    } else {
        profile.append(label(p.nombre,'Profesional'),p.nombre);
        if (!p.nombre.readOnly && namesList.length) {
            const list = node('datalist');
            list.id = 'naProfesionales';
            for (const name of namesList) list.append(new Option(name,name));
            p.nombre.setAttribute('list',list.id);
            p.nombre.placeholder = 'Elige un perfil o escribe tu nombre';
            profile.append(list);
        }
    }
    const chooseFile = node('div');
    const update = fileButton(chooseFile,'Excel de Farmacia','168 columnas · .xlsx');
    chooseFile.append(p.archivo);
    p.archivo.setAttribute('aria-label','Excel de Farmacia');
    p.archivo.onchange = () => {update(p.archivo.files[0]);p.aviso.textContent='';};
    update(p.archivo.files[0]);
    const book = group(node('b',null,'Libro de trabajo'),chooseFile);
    if (download) {
        const sample = node('button','na-link','Usar libro de prueba');
        sample.type = 'button';
        sample.onclick = async () => {
            p.preparando = sample.disabled = p.archivo.disabled = true;
            actualizar();
            const prev = p.archivo.files[0];
            p.aviso.textContent = 'Preparando el libro de prueba…';
            try {
                const response = await leerPlantilla();
                if (!response.ok) throw new Error();
                const data = await response.blob();
                if (prev !== p.archivo.files[0] || !gate.isConnected) return;
                const dt = new DataTransfer();
                dt.items.add(new File([data],'PROMueve_FH_Continuidad_DEMO.xlsx',{type:data.type}));
                p.archivo.files = dt.files;
                p.archivo.dispatchEvent(new Event('change',{bubbles:true}));
            } catch {
                p.aviso.textContent = 'Descarga la plantilla y ábrela con «Elegir Excel».';
            } finally {p.preparando = sample.disabled = p.archivo.disabled = false; actualizar();}
        };
        download.textContent = 'Descargar plantilla';
        const links = node('div','na-links');
        links.append(sample,download);
        book.append(links);
    }
    mount(gate,'farmacia',gate.querySelector('#gateTitulo'),[profile,book,p.aviso],p.boton,
        node('small',null,'El nombre identifica los actos de esta sesión hasta pulsar «Terminar». No equivale a una firma electrónica.'),change);
}
export function reuma(gate) {
    const get = id => gate.querySelector('#'+id);
    const load = get('gateStepLoad'), select = get('gateStepSelect'), prof = get('gateProfessionalSelect');
    const demo = get('r17Demo'), choose = get('gateLoadBtn'), start = get('gateConfirmBtn');
    const error = get('gateLoadError'), progress = get('progresoR17');
    const pick = get('gateExcelInput');
    const links = node('div','na-links');
    links.append(...load.querySelectorAll('a'));
    const book = group(node('b',null,'Libro de trabajo'));
    const selected = node('strong','na-loaded');
    selected.setAttribute('role','status');
    const profile = group(label(prof,'Profesional'),prof);
    fileButton(choose,'Excel de Reuma','R17 · Cinco patologías');
    demo.className = 'na-link';
    demo.textContent = 'Usar libro de prueba · 5 casos';
    const pending = node('small',null,'Abre el libro para cargar los perfiles disponibles.');
    profile.append(pending);
    load.replaceChildren(pick,choose,demo,links,progress,error);
    book.append(load,selected);
    select.replaceChildren(start);
    const refresh = () => {
        const ready = !select.classList.contains('hidden');
        if (ready && profile.parentElement !== select) select.append(profile);
        pending.hidden = ready;
        prof.disabled = !ready;
        selected.hidden = !ready;
        selected.textContent = gate.dataset.libro || 'Libro R17 de esta sesión';
        if (!ready) prof.options[0].textContent = 'Esperando el libro de trabajo';
    };
    new MutationObserver(refresh).observe(select,{attributes:true,attributeFilter:['class']});
    const title = get('gateTitulo');
    const help = node('small',null,'Solo datos ficticios. El perfil identifica los actos de esta sesión. No equivale a una firma electrónica.');
    mount(gate,'reuma',title,[profile,book],start,help);
    // El controlador R17 conserva la transición y la validación del profesional.
    profile.before(select);
    refresh();
}
export function derma() {
    const gate = document.getElementById('d02Access');
    if (!gate || gate.classList.contains('na-gate')) return;
    const get = id => document.getElementById(id);
    const pro = get('d02Pro'), book = get('d02Book'), help = get('d02AccessHelp');
    help.textContent = 'Demostración con los casos incorporados de PsO y HS. No se abre ningún archivo externo.';
    mount(gate,'derma',get('d02AccessTitle'),[group(label(pro,'Profesional'),pro),
        group(label(book,'Libro de trabajo'),book),get('d02AccessNotice')],get('d02Start'),help);
}
export function enfermeria(gate, enter) {
    const profile = node('select');
    profile.id = 'enfProfesional';
    profile.append(new Option('Selecciona tu perfil',''),new Option('Enfermería · ENF-DEMO-01','ENF-DEMO-01'));
    const book = node('select');
    book.id = 'enfLibro';
    book.append(new Option('Selecciona el libro de trabajo',''),new Option('Casos de prueba de Enfermería','demo'));
    const start = node('button');
    start.type = 'button';
    start.disabled = true;
    const ready = () => profile.value === 'ENF-DEMO-01' && book.value === 'demo';
    profile.onchange = book.onchange = () => {start.disabled = !ready();};
    const title = node('h2');
    title.id = 'enfAccesoTitulo';
    mount(gate,'enfermeria',title,[group(label(profile,'Profesional'),profile),group(label(book,'Libro de trabajo'),book)],
        start,node('small',null,'Casos incorporados. Al recargar se pierde la sesión. No se modifica ningún Excel.'));
    gate.oncancel = event => event.preventDefault();
    start.onclick = () => {if (ready() && gate.open) {gate.close();enter();}};
    gate.showModal();
}
