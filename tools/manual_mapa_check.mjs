#!/usr/bin/env node
// #1055 — El mapa del manual técnico (docs/manual-tecnico/01-mapa.md) se genera:
// la lista de páginas (§3) y el recuento de carpetas (§4) salen del árbol del repo con
// scripts/generar_mapa_manual.mjs y este check falla si el fichero guardado no está al día.
// Regenerar: node scripts/generar_mapa_manual.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOC = 'docs/manual-tecnico/01-mapa.md';
const GEN = 'scripts/generar_mapa_manual.mjs';

const results = [];
function record(name, pass, detail = '') {
  results.push({ name, pass });
  console.log(`  [${pass ? 'OK ' : 'FAIL'}] ${name}${pass ? '' : ` -> ${detail}`}`);
}
const lf = (t) => t.replace(/\r\n/g, '\n');
const fila = (pagina, texto) => `| \`${pagina}\` | ${texto} |`;

let mod = null;
try {
  mod = await import(pathToFileURL(path.join(ROOT, GEN)).href);
} catch (e) {
  record(`C1 ${GEN} se puede importar sin ejecutar nada`, false, e.message.split('\n')[0]);
}
const generarMapa = mod && mod.generarMapa;
const listarRutas = mod && mod.listarRutas;
record('C1 exporta generarMapa(texto, rutas) y listarRutas(raiz)',
  typeof generarMapa === 'function' && typeof listarRutas === 'function');

const doc = fs.existsSync(path.join(ROOT, DOC)) ? lf(fs.readFileSync(path.join(ROOT, DOC), 'utf8')) : '';
const MARCAS = ['<!-- mapa:paginas:inicio -->', '<!-- mapa:paginas:fin -->',
  '<!-- mapa:recuentos:inicio -->', '<!-- mapa:recuentos:fin -->'];
record('C2 el mapa lleva las cuatro marcas, una vez cada una',
  MARCAS.every((m) => doc.split(m).length === 2), MARCAS.filter((m) => doc.split(m).length !== 2).join(', '));

// Rutas reales: las del índice de git más las nuevas sin ignorar (así vale antes y después del commit).
const rutasGit = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').filter(Boolean).filter((r) => fs.existsSync(path.join(ROOT, r)));

if (typeof generarMapa === 'function') {
  let nuevo = '';
  try { nuevo = generarMapa(doc, rutasGit); } catch (e) { nuevo = `ERROR ${e.message}`; }
  record(`C3 ${DOC} está al día (si falla: node ${GEN})`, nuevo === doc,
    nuevo.startsWith('ERROR') ? nuevo : 'el generador cambia el fichero');
  let otra = '';
  try { otra = generarMapa(nuevo, rutasGit); } catch (e) { otra = 'ERROR'; }
  record('C4 generar dos veces da lo mismo', otra === nuevo);

  if (typeof listarRutas === 'function') {
    let rl = [];
    try { rl = listarRutas(ROOT); } catch (e) { rl = []; }
    const a = new Set(rl); const b = new Set(rutasGit);
    record('C5 listarRutas(raiz) da las mismas rutas que git (con barras /)',
      rl.length === rutasGit.length && rutasGit.every((r) => a.has(r)) && rl.every((r) => b.has(r)),
      `${rl.length} frente a ${rutasGit.length}`);
  }

  // Árbol inventado: no depende del repo.
  const base = [
    '# Mapa', '', 'Texto a mano antes.', '',
    '<!-- mapa:paginas:inicio -->',
    'Home (1):', '', '| Página | Para qué |', '|---|---|', fila('index.html', 'Portada.'), '',
    'Reuma (2):', '', '| Página | Para qué |', '|---|---|', fila('seguimiento.html', 'Formulario de seguimiento.'),
    fila('dashboard_search.html', 'Búsqueda.'), '',
    'Farmacia (1):', '', '| Página | Para qué |', '|---|---|', fila('farmacia_index.html', 'Inicio de Farmacia.'),
    '<!-- mapa:paginas:fin -->', '',
    'Texto a mano en medio.', '',
    '<!-- mapa:recuentos:inicio -->', 'viejo', '<!-- mapa:recuentos:fin -->', '',
    'Texto a mano después.', '',
  ].join('\n');
  const rutas = [
    'index.html', 'seguimiento.html', 'farmacia_index.html', 'farmacia_nueva.html', 'nexus_home.html',
    'scripts/a.js', 'scripts/b.js', 'scripts/sub/c.js',
    'modules/x.js', 'modules/nexus/y.js', 'modules/nexus/piezas/z.js', 'modules/home/h.js',
    'css/t.css', 'tools/k.mjs', 'tools/fixtures/f.json', 'docs/d.md', 'schemas/s.json',
    'muestra/no_es_pagina.html', 'previews/caceres-fh/vieja.html',
  ];
  let g = '';
  try { g = generarMapa(base, rutas); } catch (e) { g = `ERROR ${e.message}`; }
  const bloque = (g.split('<!-- mapa:paginas:inicio -->')[1] || '').split('<!-- mapa:paginas:fin -->')[0] || '';
  const seccion = (titulo) => (bloque.split(titulo)[1] || '').split(/\n(?:Home|Reuma|Farmacia) \(\d+\):/)[0];

  record('C6 página nueva: entra en su grupo con «Pendiente de describir.» y el recuento sube',
    bloque.includes('Farmacia (2):') && seccion('Farmacia (2):').includes(fila('farmacia_nueva.html', 'Pendiente de describir.')), g.slice(0, 120));
  record('C7 página borrada: su fila desaparece y el recuento baja',
    bloque.includes('Reuma (1):') && !bloque.includes('dashboard_search.html'));
  record('C8 las descripciones escritas a mano se conservan',
    seccion('Reuma (1):').includes(fila('seguimiento.html', 'Formulario de seguimiento.'))
    && seccion('Farmacia (2):').includes(fila('farmacia_index.html', 'Inicio de Farmacia.')));
  record('C9 grupos: index.html y nexus_home.html son Home; farmacia_*.html Farmacia; el resto de la raíz, Reuma',
    bloque.includes('Home (2):') && seccion('Home (2):').includes(fila('nexus_home.html', 'Pendiente de describir.')));
  record('C10 solo cuentan los .html de la raíz (no muestra/ ni previews/)',
    !bloque.includes('no_es_pagina') && !bloque.includes('vieja.html'));
  record('C11 orden: las filas existentes mantienen su orden y las nuevas van al final del grupo',
    seccion('Farmacia (2):').indexOf('farmacia_index.html') < seccion('Farmacia (2):').indexOf('farmacia_nueva.html'));

  const rec = (g.split('<!-- mapa:recuentos:inicio -->')[1] || '').split('<!-- mapa:recuentos:fin -->')[0] || '';
  const esperado = [
    '| Carpeta | Ficheros |', '|---|---|',
    '| `scripts/` | 3 |', '| `modules/` (solo la raíz) | 1 |', '| `modules/nexus/` | 2 |',
    '| `css/` | 1 |', '| `tools/` | 2 |', '| `docs/` | 1 |', '| `schemas/` | 1 |',
  ];
  record('C12 recuentos: tabla fija de 7 carpetas (recursivo salvo «solo la raíz»)',
    rec.trim() === esperado.join('\n'), JSON.stringify(rec.trim().split('\n').slice(0, 4)));
  const fuera = (t) => t.replace(/<!-- mapa:(\w+):inicio -->[\s\S]*?<!-- mapa:\1:fin -->/g, '<>');
  record('C13 el texto fuera de las marcas no cambia', fuera(g) === fuera(base));
  let lanzo = false;
  try { generarMapa('# sin marcas\n', rutas); } catch (e) { lanzo = /marca/i.test(e.message); }
  record('C14 sin marcas lanza un error que dice «marca»', lanzo);
}

record('C15 el mapa guardado no tiene páginas sin describir', !doc.includes('Pendiente de describir'));
record('C16 §4 sin recuentos escritos a mano (salen del bloque generado)',
  !/\b(72|339) ficheros\b|33 módulos/.test(doc));
const raizHtml = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));
const sinBarra = raizHtml.filter((f) => !['index.html', 'nexus_home.html'].includes(f))
  .filter((f) => !fs.readFileSync(path.join(ROOT, f), 'utf8').includes('<nx-shell'));
record('C17 todas las páginas salvo la Home llevan <nx-shell> (el mapa ya no da la cifra a mano)',
  sinBarra.length === 0 && !/otras \d+ páginas/.test(doc), sinBarra.join(', '));
const lista = fs.readFileSync(path.join(ROOT, 'tools/ci_checks.list'), 'utf8').split(/\r?\n/).map((l) => l.trim());
record('C18 este check está en tools/ci_checks.list (lo corre CI)', lista.includes('manual_mapa_check.mjs'));

const fallos = results.filter((r) => !r.pass).length;
console.log(`\nmanual_mapa_check: ${results.length - fallos}/${results.length} OK`);
process.exit(fallos ? 1 : 0);
