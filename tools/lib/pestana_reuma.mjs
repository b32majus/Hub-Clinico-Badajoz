// El libro y el profesional pertenecen a la pestaña que pasó por Inicio.
export function pestanaReuma(context) {
    const pages = context.pages();
    if (pages.length !== 1 || !new URL(pages[0].url()).pathname.endsWith('/reuma_index.html')) {
        throw new Error('Se esperaba una única pestaña en el inicio de Reuma');
    }
    return pages[0];
}

// Los casos independientes descartan la captura anterior desde la propia interfaz.
// La recuperación por F5 y las pruebas de continuidad usan su navegación original.
export async function abrirCasoReuma(page, url) {
    if (/\/(primera_visita|seguimiento)\.html$/.test(new URL(page.url()).pathname)) {
        await Promise.all([
            page.waitForNavigation({ waitUntil: 'load' }),
            page.locator('#btnNuevoPaciente').click({ timeout: 8000 })
        ]);
    }
    await page.goto(url, { waitUntil: 'load' });
    if (new URL(page.url()).pathname !== new URL(url).pathname) {
        throw new Error('No se abrió la pantalla solicitada para el caso de Reuma');
    }
}
