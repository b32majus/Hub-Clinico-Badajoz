#!/usr/bin/env node
'use strict';
/**
 * Genera el mapa del manual técnico (docs/manual-tecnico/01-mapa.md):
 * la lista de páginas (§3) y el recuento de carpetas (§4) salen del árbol
 * real del repositorio. Las descripciones de las páginas se escriben a mano;
 * una página nueva entra como «Pendiente de describir.» y hay que describirla
 * en la misma PR (lo exige tools/manual_mapa_check.mjs).
 *
 * Uso: node scripts/generar_mapa_manual.mjs
 *      node scripts/generar_mapa_manual.mjs --comprobar  (falla si cambiaría)
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOC = 'docs/manual-tecnico/01-mapa.md';

const PAGINAS_INICIO = '<!-- mapa:paginas:inicio -->';
const PAGINAS_FIN = '<!-- mapa:paginas:fin -->';
const RECUENTOS_INICIO = '<!-- mapa:recuentos:inicio -->';
const RECUENTOS_FIN = '<!-- mapa:recuentos:fin -->';
const MARCAS = [PAGINAS_INICIO, PAGINAS_FIN, RECUENTOS_INICIO, RECUENTOS_FIN];

const GRUPOS = ['Home', 'Reuma', 'Farmacia'];
const PENDIENTE = 'Pendiente de describir.';

// Rutas reales del repo: índice de git más ficheros nuevos no ignorados,
// sin los que ya no existen en disco. Siempre con barras `/`.
export function listarRutas(raiz) {
  const salida = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
    cwd: raiz,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  return salida
    .split('\n')
    .filter(Boolean)
    .map((ruta) => ruta.replace(/\\/g, '/'))
    .filter((ruta) => fs.existsSync(path.join(raiz, ruta)));
}

function grupoDe(pagina) {
  if (pagina === 'index.html' || pagina === 'nexus_home.html') return 'Home';
  if (pagina.startsWith('farmacia_')) return 'Farmacia';
  return 'Reuma';
}

// Sustituye lo que hay entre dos marcas dejando una línea a cada lado,
// de forma que generar dos veces dé exactamente lo mismo.
function reemplazarBloque(texto, inicio, fin, contenido) {
  const desde = texto.indexOf(inicio);
  const hasta = texto.indexOf(fin, desde + inicio.length);
  return texto.slice(0, desde + inicio.length) + '\n' + contenido + '\n' + texto.slice(hasta);
}

export function generarMapa(texto, rutas) {
  const doc = texto.replace(/\r\n/g, '\n');
  for (const marca of MARCAS) {
    if (doc.split(marca).length !== 2) throw new Error(`Falta la marca ${marca} (o está repetida)`);
  }

  const paginasRaiz = rutas.filter((ruta) => ruta.endsWith('.html') && !ruta.includes('/'));
  const bloquePaginas = doc.slice(
    doc.indexOf(PAGINAS_INICIO) + PAGINAS_INICIO.length,
    doc.indexOf(PAGINAS_FIN),
  );

  const descripciones = new Map();
  const existentes = [];
  for (const linea of bloquePaginas.split('\n')) {
    const fila = /^\|\s*`([^`]+)`\s*\|\s*(.*?)\s*\|\s*$/.exec(linea);
    if (!fila) continue;
    const pagina = fila[1];
    const descripcion = fila[2];
    if (!existentes.includes(pagina)) existentes.push(pagina);
    if (!descripciones.has(pagina)) descripciones.set(pagina, descripcion);
  }

  const lineas = [];
  for (const grupo of GRUPOS) {
    const vigentes = existentes.filter((p) => paginasRaiz.includes(p) && grupoDe(p) === grupo);
    const nuevas = paginasRaiz
      .filter((p) => !existentes.includes(p) && grupoDe(p) === grupo)
      .sort();
    const paginas = [...vigentes, ...nuevas];
    if (lineas.length) lineas.push('');
    lineas.push(`${grupo} (${paginas.length}):`, '', '| Página | Para qué |', '|---|---|');
    for (const pagina of paginas) {
      const escrita = descripciones.get(pagina);
      lineas.push(`| \`${pagina}\` | ${escrita && escrita.trim() ? escrita : PENDIENTE} |`);
    }
  }

  const recuentos = [
    ['`scripts/`', rutas.filter((r) => r.startsWith('scripts/')).length],
    ['`modules/` (solo la raíz)',
      rutas.filter((r) => r.startsWith('modules/') && !r.slice('modules/'.length).includes('/')).length],
    ['`modules/nexus/`', rutas.filter((r) => r.startsWith('modules/nexus/')).length],
    ['`css/`', rutas.filter((r) => r.startsWith('css/')).length],
    ['`tools/`', rutas.filter((r) => r.startsWith('tools/')).length],
    ['`docs/`', rutas.filter((r) => r.startsWith('docs/')).length],
    ['`schemas/`', rutas.filter((r) => r.startsWith('schemas/')).length],
  ];
  const contenidoRecuentos = [
    '| Carpeta | Ficheros |',
    '|---|---|',
    ...recuentos.map(([carpeta, n]) => `| ${carpeta} | ${n} |`),
  ].join('\n');

  const conPaginas = reemplazarBloque(doc, PAGINAS_INICIO, PAGINAS_FIN, lineas.join('\n'));
  return reemplazarBloque(conPaginas, RECUENTOS_INICIO, RECUENTOS_FIN, contenidoRecuentos);
}

const esPrincipal = Boolean(process.argv[1])
  && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (esPrincipal) {
  const destino = path.join(ROOT, DOC);
  const doc = fs.readFileSync(destino, 'utf8');
  const nuevo = generarMapa(doc, listarRutas(ROOT));
  if (process.argv.includes('--comprobar')) {
    if (nuevo !== doc.replace(/\r\n/g, '\n')) {
      console.error(`ERROR: ${DOC} no está al día. Ejecuta: node scripts/generar_mapa_manual.mjs`);
      process.exit(1);
    }
  } else if (nuevo !== doc) {
    fs.writeFileSync(destino, nuevo, 'utf8');
    console.log(`${DOC} regenerado.`);
  }
}
