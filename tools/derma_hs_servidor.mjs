// #1181 · Mismo arnés, sirviendo los dos módulos ES con el MIME que exige Chromium.
import { abrirPruebaFarmacia } from './lib/farmacia_browser.mjs';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export async function abrirPruebaDerma() {
    const sesion = await abrirPruebaFarmacia();
    const { server, ROOT, base } = sesion;
    const rutas = new Set(['/modules/derma/ihs4.mjs', '/modules/derma/hs_actividad.mjs']);
    const [servir] = server.listeners('request');
    server.off('request', servir);
    server.on('request', (req, res) => {
        const ruta = new URL(req.url, base).pathname;
        if (!rutas.has(ruta)) return servir(req, res);
        try {
            const contenido = readFileSync(join(ROOT, ruta));
            res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' });
            res.end(contenido);
        } catch {
            res.writeHead(404).end();
        }
    });
    return sesion;
}
