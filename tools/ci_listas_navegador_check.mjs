// Vigila que ninguna prueba de navegador se quede sin correr en GitHub (#1142):
// cada tools/*browser_check*.mjs debe estar en ci_checks_navegador.list (cada push)
// o en ci_checks_navegador_lentas.list (cada noche), y ambas listas solo nombran
// ficheros que existen.
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const dir = new URL('./', import.meta.url);
const leer = (f) => readFileSync(new URL(f, dir), 'utf8')
  .split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
const rapidas = leer('ci_checks_navegador.list');
const lentas = leer('ci_checks_navegador_lentas.list');
const errores = [];
const enListas = new Set([...rapidas, ...lentas]);
for (const f of readdirSync(dir).filter((n) => /browser_check.*\.mjs$/.test(n)).sort()) {
  if (!enListas.has(f)) errores.push(`sin lista: ${f} (añádela a ci_checks_navegador.list o _lentas.list)`);
}
for (const f of [...rapidas, ...lentas]) {
  if (!existsSync(new URL(f, dir))) errores.push(`no existe: ${f}`);
}
for (const f of rapidas.filter((f) => lentas.includes(f))) errores.push(`en las dos listas: ${f}`);
if (errores.length) { console.error(errores.join('\n')); process.exit(1); }
console.log(`ok: ${rapidas.length} pruebas de navegador en cada push y ${lentas.length} cada noche`);
