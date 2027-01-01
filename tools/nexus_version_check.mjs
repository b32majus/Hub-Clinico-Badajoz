// Ejecutar desde la raíz. Cada huella incluye las referencias finales de sus dependencias.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {posix as path} from 'node:path';
const write = process.argv.includes('--write');
const pages = fs.readdirSync('.').filter(p=>p.endsWith('.html')).sort();
const entries = [...pages, 'enfermeria/index.html', 'modules/r17/sesion.html'];
const logical = text => text.replace(/\r\n/g,'\n');
// Separar rachas de nueve cifras para no confundir una versión con un teléfono.
const formatId = id => id.replace(/(\d{6})(?=\d{3})/g,'$1_');
const digest = text => formatId(createHash('sha256').update(logical(text)).digest('hex').slice(0,12));

// Cada referencia depende del contenido final del hijo, incluidos sus propios enlaces.
// Un ciclo o un recurso ausente abortan el cálculo antes de modificar el primer archivo.
function plan(roots, read) {
    const consumers = new Map(), files = new Map(), output = new Map(), versions = new Map();
    const visiting = new Set();
    function visit(file) {
        if (versions.has(file)) return versions.get(file);
        if (visiting.has(file)) throw Error('Ciclo de recursos en ' + [...visiting, file].join(' → '));
        visiting.add(file);
        const source = read(file);
        files.set(file, source);
        function link(match, start, url, rootRelative = false) {
            const dep = rootRelative === true ? url : path.join(path.dirname(file),url);
            if (!/^(?:modules\/|scripts\/|css\/|enfermeria\/|[\w-]+\.(?:css|js)$)/.test(dep)) return match;
            if (!consumers.has(dep)) consumers.set(dep,new Set());
            consumers.get(dep).add(file);
            return start + url + '?v=' + visit(dep);
        }
        let text = source.replace(/((?:src|href)=["']|(?:from|import)\s+["']|@import url\(["'])([\w./-]+\.(?:js|css))(?:\?v=[\w.-]+)?(?=["'])/g, link);
        if (['modules/reumaMemoria.js','modules/reumaWorker.js','modules/reumaHoja.js'].includes(file)) {
            text = text.replace(/((?:new URL|new Worker|importScripts)\(['"])(reuma\w+\.js)(?:\?v=[\w.-]+)?(?=["'])/g, link);
        }
        if (file === 'modules/home/home-page.js') {
            text = text.replace(/(import\(['"])(\.\.\/nexus\/piezas\/nx-shell\.js)(?:\?v=[\w.-]+)?(?=['"])/g, link);
        }
        if (['script.js','scripts/farmacia_selector_profesional.js','enfermeria/contacto.js'].includes(file)) {
            text = text.replace(/(import\(['"])((?:\.\.?\/)modules\/nexus\/acceso\.js)(?:\?v=[\w.-]+)?(?=["'])/g, link);
        }
        if (['modules/nexus/acceso.js','scripts/farmacia_validacion.js','scripts/farmacia_primera_visita.js'].includes(file)) {
            text = text.replace(/(["'])(css\/(?:nexus_acceso|farmacia_validacion|farmacia_primera_visita)\.css)(?:\?v=[\w.-]+)?(?=["'])/g,
                (match,start,url)=>link(match,start,url,true));
        }
        if (file === 'enfermeria/contacto.js') {
            text = text.replace(/(["'])([\w-]+\.html)(?:\?v=[\w.-]+)?(?=["'])/g, link);
        }
        visiting.delete(file);
        output.set(file,text);
        versions.set(file,digest(text));
        return versions.get(file);
    }
    // El sistema de diseño se distribuye como pareja indivisible en las páginas raíz.
    // Una modificación en cualquiera de las dos hojas invalida solo la pareja.
    if (roots.includes('index.html')) {
        const system = ['css/nexus_tokens.css','css/nexus_base.css'];
        for (const file of system) visit(file);
        const common = digest(JSON.stringify(system.map(file=>logical(output.get(file)))));
        for (const file of system) versions.set(file,common);
    }
    for (const root of roots) visit(root);
    return {consumers,files,output,versions};
}

// Prueba del contrato de regeneración sin escribir en la aplicación.
function comprobarAislamiento() {
    const first = plan(entries, file=>fs.readFileSync(file,'utf8')).output;
    const second = plan([...entries].reverse(), file=>first.get(file)).output;
    for (const [file,text] of first) {
        if (second.get(file)!==text) throw Error('Regeneración inestable en '+file);
    }
    for (const [leaf, changed, stable] of [
        ['modules/reumaXml.js', ['modules/reumaHoja.js','modules/reumaWorker.js','modules/reumaMemoria.js','modules/r17/sesion.html','reuma_index.html'], ['index.html','farmacia_index.html']],
        ['modules/reumaCabecera.js', ['primera_visita.html','seguimiento.html'], ['farmacia_validacion.html','enfermeria/index.html']],
        ['scripts/farmacia_validacion.js', ['farmacia_validacion.html'], ['primera_visita.html','enfermeria/index.html']],
        ['enfermeria/comun.js', ['enfermeria/comun.html','enfermeria/contacto.js','enfermeria/index.html'], ['farmacia_validacion.html','primera_visita.html']],
        ['css/nexus_base.css', ['primera_visita.html','farmacia_validacion.html','enfermeria/index.html'], ['modules/nexus/piezas/nx-shell.js','css/nexus_acceso.css']],
        ['modules/nexus/menus.js', ['modules/nexus/piezas/nx-shell.js','primera_visita.html','farmacia_validacion.html','modules/home/home-page.js','index.html'], ['enfermeria/index.html']]
    ]) {
        const trial = plan(entries,file=>first.get(file)+(file===leaf?'\n/* prueba */':'')).output;
        for (const file of changed) if (!first.has(file) || trial.get(file)===first.get(file)) throw Error('Falta propagar '+leaf+' a '+file);
        for (const file of stable) if (!first.has(file) || trial.get(file)!==first.get(file)) throw Error('Propagación ajena de '+leaf+' a '+file);
    }
    const ui = first.get('index.html');
    const versions = [...ui.matchAll(/css\/nexus_(?:tokens|base)\.css\?v=([\w-]+)/g)].map(m=>m[1]);
    if (versions.length!==2 || versions[0]!==versions[1]) throw Error('Estilos comunes desalineados');
    if (digest('a\nb')!==digest('a\r\nb')) throw Error('La huella depende del sistema operativo');
    if (/\d{9}/.test(formatId('123456789012'))) throw Error('Versión ambigua');
    let cycle = false;
    try { plan(['a.js'],()=> 'import "./a.js"'); } catch (e) { cycle = e.message.startsWith('Ciclo de recursos'); }
    if (!cycle) throw Error('Ciclo sin detectar');
}
comprobarAislamiento();

const {consumers,files,output} = plan(entries, file=>fs.readFileSync(file,'utf8'));
// Los contratos críticos siguen siendo obligatorios al regenerar el mapa.
for (const page of pages) {
    const html = files.get(page);
    const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"?]+)/g)].map(m=>m[1]);
    function requireScript(resource, before) {
        const pos = scripts.indexOf(resource);
        if (pos < 0 || pos !== scripts.lastIndexOf(resource) || (before && pos >= scripts.indexOf(before))) {
            throw new Error(page+' necesita una carga única de '+resource+(before?' antes de '+before:''));
        }
    }
    if (['primera_visita.html','seguimiento.html'].includes(page)) {
        requireScript('modules/cuestionarios.js','modules/reuma_mdhaq.js');
        requireScript('modules/reuma_mdhaq.js','modules/customSelect.js');
    }
    if (scripts.includes('modules/formController.js')) requireScript('modules/cuestionarios.js','modules/formController.js');
    if (page.startsWith('farmacia_')) {
        requireScript('scripts/farmacia_selector_profesional.js');
        requireScript('scripts/farmacia_common.js');
        const reader = 'scripts/farmacia_bridge_v2_reader.js';
        if (scripts.includes(reader)) requireScript('scripts/farmacia_export_v2_core.js',reader);
    }
    if (['primera_visita.html','seguimiento.html'].includes(page)) { requireScript('modules/reumaBorrador.js'); requireScript('modules/reumaIdentidad.js','modules/reumaBorrador.js'); requireScript('modules/reumaCurrentPatient.js','modules/reumaIdentidad.js'); }
    if (/^(?:farmacia_)?(?:primera_visita|seguimiento)\.html$|^farmacia_(?:validacion|index)\.html$/.test(page)) {
        requireScript('modules/confirmarDescarte.js');
    }
    if (/^farmacia_(?:primera_visita|seguimiento)\.html$/.test(page)) {
        requireScript('modules/cuestionarios.js','modules/farmacia_proms_servicio.js');
        requireScript('modules/farmacia_proms_servicio.js','scripts/'+page.replace('.html','.js'));
    }
}

function verify(file,content) {
    // Git puede restaurar CRLF en .md. El resto de diferencias sí invalida el mapa.
    const current = files.get(file) ?? (fs.existsSync(file) ? fs.readFileSync(file,'utf8') : null);
    if (current !== null && current.replace(/\r\n/g,'\n') === content.replace(/\r\n/g,'\n')) return;
    if(write) fs.writeFileSync(file,content);
    else {console.error(file+' desactualizado. Ejecuta node tools/nexus_version_check.mjs --write');process.exitCode=1;}
}
for (const [file,content] of output) verify(file,content);
const lines=['# Dependencias directas de Nexus','','Generado con node tools/nexus_version_check.mjs --write. La verificación falla si cambian las dependencias o la versión de un recurso. Incluye enlaces locales estáticos de las páginas raíz, sus dependencias y las pantallas de Enfermería cargadas por contacto.js. Cada recurso usa la huella de su contenido con sus enlaces ya actualizados. Para eventos, almacenamiento y salidas consulta la guía de mantenimiento.','','| Recurso | Lo cargan |','|---|---|'];
for(const dep of [...consumers.keys()].sort()) lines.push('| '+dep+' | '+[...consumers.get(dep)].sort().join(', ')+' |');
verify('docs/manual-tecnico/09-dependencias.md',lines.join('\n')+'\n');
console.log(entries.length+' entradas, '+consumers.size+' recursos con versión independiente.');
