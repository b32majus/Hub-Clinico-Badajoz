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

// Preparar una prescripción por las acciones del formulario y comprobar el texto real.
export async function prepararD19(page, rx) {
    await rx.getByRole('button', {name:'Prescribir', exact:true}).click();
    const card = rx.locator('.t2card').last();
    const campo = label => card.getByLabel(label, {exact:true});
    await campo('Buscar medicamento CIMA').fill('Prueba D19');
    await campo('Buscar medicamento CIMA').press('Tab');
    await campo('Dosis').fill('Dosis sintética');
    await campo('Vía').selectOption({label:'SC'});
    await campo('Pauta').selectOption('OTRO');
    await campo('Otra pauta').fill('Pauta sintética HS');
    await campo('Inducción').selectOption({label:'No'});
    await campo('Solicitud a FH').selectOption({label:'Inicio'});
    await campo('Marca comercial solicitada').fill('Marca de prueba');
    await campo('Justificación clínica').fill('Motivo de prueba');
    await campo('Analítica completa <3 meses').selectOption({index:1});
    await campo('Vacunación completa o revisada').selectOption({index:1});
    await campo('Ninguno de los anteriores').check();
}
export async function copiarD19(page) {
    await page.locator('#reviewFH').click();
    await page.locator('#estadoFH11').filter({hasText:'Copiado al portapapeles'}).waitFor();
    return page.evaluate(() => navigator.clipboard.readText());
}
