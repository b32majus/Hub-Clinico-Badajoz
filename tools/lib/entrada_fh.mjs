// Preparar la sesión por los mismos controles que usa el profesional.
// Sin inyección de identidad ni de estado en el navegador.
import { fileURLToPath } from 'node:url';
const plantilla = fileURLToPath(new URL('../../templates/PROMueve_FH_Continuidad_DEMO.xlsx', import.meta.url));
export async function identificarFH(page, file = plantilla) {
    await page.waitForSelector('#fhExcelSesion');
    if (await page.isEditable('#fhNombreSesion')) await page.fill('#fhNombreSesion', 'Profesional sintético QA');
    await page.setInputFiles('#fhExcelSesion', file);
    await page.click('#gateConfirmBtn');
    await page.waitForSelector('#sessionGate', { state: 'detached', timeout: 15000 });
}
// Cargar otro libro en Inicio y esperar a que termine (#1208). No sirve esperar a
// que haya pacientes: ya los hay, los del libro con el que se abrió la sesión.
// El aviso se emite cuando el libro nuevo está activo y guardado en la pestaña.
export async function cargarLibroFH(page, file, { timeout = 10000 } = {}) {
    await page.evaluate(() => {
        window.__libroFHCargado = false;
        document.addEventListener('farmacia:data-imported', function alCargar(event) {
            if (event.detail?.kind !== 'farmacia' || event.detail.restored) return;
            document.removeEventListener('farmacia:data-imported', alCargar);
            window.__libroFHCargado = true;
        });
    });
    await page.setInputFiles('#inputExcelFarmacia', file);
    await page.waitForFunction(() => window.__libroFHCargado === true, null, { timeout });
}
export async function abrirFH(page, url, opciones) {
    const destino = new URL(url);
    if (/\/farmacia_[^/]+\.html$/.test(destino.pathname) && !page.url().startsWith(destino.origin + '/farmacia_')) {
        await page.goto(new URL('farmacia_index.html', destino).href);
        if (await page.isVisible('#fhExcelSesion')) await identificarFH(page);
    }
    return page.goto(url, opciones);
}
