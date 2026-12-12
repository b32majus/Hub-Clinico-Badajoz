// Vigila que NINGUNA prueba de tools/ se quede sin correr (#1142, ampliado en #1150).
// Cada tools/*check*.{mjs,js,cjs,py} debe estar en un solo sitio:
//   - tools/ci_checks.list            (GitHub, sin navegador, cada push)
//   - tools/ci_checks_navegador.list  (GitHub, con navegador, cada push)
//   - tools/ci_checks_navegador_lentas.list (VPS, cada noche)
//   - un script de package.json alcanzable desde verify:nexus
// salvo las EXCLUIDAS de abajo, con su motivo. Las listas solo nombran ficheros
// que existen. Las pruebas de navegador (*browser_check*) van en una lista de navegador.
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const dir = new URL('./', import.meta.url);
const leer = (f) => readFileSync(new URL(f, dir), 'utf8')
  .split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));

// No son pruebas del producto: comprueban los modelos de OpenCode del equipo.
const EXCLUIDAS = new Set([
  'check-experimental-openai-visual-handoff.mjs',
  'check-free-models.mjs',
  'check-free-visual-handoff.mjs',
  'check-go-models.mjs',
  'check-standard-visual-handoff.mjs',
]);

const sinNavegador = leer('ci_checks.list');
const rapidas = leer('ci_checks_navegador.list');
const lentas = leer('ci_checks_navegador_lentas.list');

const scripts = JSON.parse(readFileSync(new URL('../package.json', dir), 'utf8')).scripts;
const vistos = new Set();
const expandir = (k) => {
  if (vistos.has(k)) return '';
  vistos.add(k);
  return (scripts[k] || '').replace(/npm run ([\w:-]+)/g, (_, n) => ' ' + expandir(n) + ' ');
};
const enVerify = [...new Set([...expandir('verify:nexus').matchAll(/tools\/([\w.-]+)/g)].map((m) => m[1]))]
  .filter((f) => !/\.list$/.test(f) && f !== 'ci_runner.mjs');

const sitios = new Map();
const apuntar = (lista, nombre) => {
  for (const f of lista) sitios.set(f, [...(sitios.get(f) || []), nombre]);
};
apuntar(sinNavegador, 'ci_checks.list');
apuntar(rapidas, 'ci_checks_navegador.list');
apuntar(lentas, 'ci_checks_navegador_lentas.list');
apuntar(enVerify, 'verify:nexus');

const errores = [];
const pruebas = readdirSync(dir).filter((n) => /check/.test(n) && /\.(mjs|js|cjs|py)$/.test(n)).sort();
for (const f of pruebas) {
  const donde = sitios.get(f) || [];
  if (EXCLUIDAS.has(f)) {
    if (donde.length) errores.push(`excluida pero listada: ${f} (${donde.join(', ')})`);
    continue;
  }
  if (!donde.length) errores.push(`no corre en ningún sitio: ${f} (añádela a una lista o a verify:nexus)`);
  if (donde.length > 1) errores.push(`corre en dos sitios: ${f} (${donde.join(', ')})`);
  if (/browser_check/.test(f) && donde.length && !donde.some((d) => /navegador|verify/.test(d))) {
    errores.push(`prueba de navegador en la lista sin navegador: ${f}`);
  }
  if (/\.py$/.test(f) && donde.length && !donde.includes('verify:nexus')) {
    errores.push(`prueba de Python fuera de verify:nexus: ${f} (ci_runner solo lanza node)`);
  }
}
for (const [f, donde] of sitios) {
  if (!existsSync(new URL(f, dir))) errores.push(`no existe: ${f} (${donde.join(', ')})`);
}
if (errores.length) { console.error(errores.join('\n')); process.exit(1); }
console.log(`ok: ${pruebas.length - EXCLUIDAS.size} pruebas, todas en un sitio (${sinNavegador.length} sin navegador, ${rapidas.length} navegador cada push, ${lentas.length} cada noche, ${enVerify.length} en verify:nexus); ${EXCLUIDAS.size} excluidas`);
