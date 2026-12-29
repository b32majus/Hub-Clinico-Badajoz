// Ejecuta los checks listados en tools/ci_checks.list (uno por línea), 4 a la vez.
// Sale con 1 si alguno falla e imprime el final de su salida.
// Con un argumento usa otra lista: tools/ci_checks_navegador.list = checks de navegador
// (Playwright), 2 a la vez (#1141).
import { readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const listFile = process.argv[2] ? new URL('../' + process.argv[2], import.meta.url) : new URL('./ci_checks.list', import.meta.url);
let list = readFileSync(listFile, 'utf8')
  .split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
// Sin grupo explícito se ejecuta la lista íntegra, también en el VPS.
const group = process.env.NEXUS_BROWSER_GROUP;
if (process.argv[2] === 'tools/ci_checks_navegador.list' && group) {
  if (group === 'core') {
    console.log('Navegador delegado en browser-1 y browser-2');
    process.exit(0);
  }
  if (!['browser-1','browser-2'].includes(group)) throw new Error('Grupo no válido');
  list = list.filter((_, i) => group === 'browser-' + (i % 2 + 1));
  if (!list.length) throw new Error('Grupo vacío');
}
const LIMIT = Number(process.env.CI_RUNNER_CONCURRENCY || (process.argv[2] ? 2 : 4));
const TIMEOUT_MS = Number(process.env.CI_RUNNER_TIMEOUT_MS || 180000);
const failed = [];
let next = 0;

function run(file) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ['tools/' + file], { cwd: root });
    let out = '';
    let resto = '';
    const fallos = []; // líneas de fallo, aunque queden fuera de los últimos 4000 caracteres
    const cap = (d) => {
      out = (out + d).slice(-4000);
      const lineas = (resto + d).split('\n');
      resto = lineas.pop().slice(-2000);
      for (const l of lineas) {
        if (/\bFAIL\b/.test(l) && !/planted/.test(l) && fallos.length < 20) fallos.push(l.slice(0, 400));
      }
    };
    child.stdout.on('data', cap);
    child.stderr.on('data', cap);
    const timer = setTimeout(() => { out += '\n[tiempo agotado]'; child.kill('SIGKILL'); }, TIMEOUT_MS);
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code !== 0) failed.push({ file, code, out, fallos });
      console.log((code === 0 ? 'ok   ' : 'FALLA') + ' ' + file);
      resolve();
    });
  });
}

async function worker() {
  while (next < list.length) await run(list[next++]);
}

await Promise.all(Array.from({ length: LIMIT }, worker));
console.log(`\n${list.length - failed.length}/${list.length} checks correctos`);
for (const f of failed) {
  console.log(`\n--- ${f.file} (rc ${f.code}) ---`);
  if (f.fallos.length) console.log(`Líneas de fallo:\n${f.fallos.join('\n')}\n---`);
  console.log(f.out);
}
process.exit(failed.length ? 1 : 0);
