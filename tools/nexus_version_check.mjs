// Ejecutar desde la raíz. La huella ignora únicamente los sufijos que regenera.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {posix as path} from 'node:path';
const write = process.argv.includes('--write');
const consumers = new Map(), files = new Map();
const pages = fs.readdirSync('.').filter(p=>p.endsWith('.html')).sort();
const links = /((?:src|href)=["']|(?:from|import)\s+["']|@import url\(["'])([\w./-]+\.(?:js|css))(?:\?v=[\w.-]+)?(?=["'])/g;
function rewrite(file, source, version) {
    return source.replace(links,(match,start,url)=>{
        const dep=path.join(path.dirname(file),url);
        if (!/^(?:modules\/|scripts\/|css\/|[\w-]+\.(?:css|js)$)/.test(dep)) return match;
        if(!consumers.has(dep)) consumers.set(dep,new Set());
        consumers.get(dep).add(file);
        if (!files.has(dep)) files.set(dep,fs.readFileSync(dep,'utf8'));
        return start+url+version;
    });
}
for(const p of pages) files.set(p,fs.readFileSync(p,'utf8'));
const hash=createHash('sha256');
for(const [file,source] of files) {
    const normalized=rewrite(file,source,'');
    if(!pages.includes(file)) hash.update(file+'\0'+normalized.replace(/\r\n/g,'\n')+'\0');
}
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
const version='?v=20261227-'+hash.digest('hex').slice(0,12);
function verify(file,content) {
    // Git puede restaurar CRLF en .md. El resto de diferencias sí invalida el mapa.
    const current = files.get(file) ?? (fs.existsSync(file) ? fs.readFileSync(file,'utf8') : null);
    if (current !== null && current.replace(/\r\n/g,'\n') === content.replace(/\r\n/g,'\n')) return;
    if(write) fs.writeFileSync(file,content);
    else {console.error(file+' desactualizado. Ejecuta node tools/nexus_version_check.mjs --write');process.exitCode=1;}
}
for (const [file,source] of files) verify(file,rewrite(file,source,version));
const lines=['# Dependencias directas de Nexus','','Generado con node tools/nexus_version_check.mjs --write. La verificación falla si cambian las dependencias o la versión de un recurso. Solo incluye cargas locales estáticas de páginas raíz, importaciones de la barra y hojas propias. Para eventos, almacenamiento y salidas consulta la guía de mantenimiento.','','| Recurso | Lo cargan |','|---|---|'];
for(const dep of [...consumers.keys()].sort()) lines.push('| '+dep+' | '+[...consumers.get(dep)].sort().join(', ')+' |');
verify('docs/manual-tecnico/09-dependencias.md',lines.join('\n')+'\n');
console.log(pages.length+' páginas, '+consumers.size+' recursos '+version);
