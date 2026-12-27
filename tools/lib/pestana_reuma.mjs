// El libro y el profesional pertenecen a la pestaña que pasó por Inicio.
export function pestanaReuma(context) {
    const pages = context.pages();
    if (pages.length !== 1 || !new URL(pages[0].url()).pathname.endsWith('/reuma_index.html')) {
        throw new Error('Se esperaba una única pestaña en el inicio de Reuma');
    }
    return pages[0];
}
