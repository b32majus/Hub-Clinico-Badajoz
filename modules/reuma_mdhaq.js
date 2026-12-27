// Antes de customSelect, del borrador y de los manejadores de Reuma.
document.querySelectorAll('[data-mdhaq-reuma]').forEach(function (node) {
    globalThis.NexusCuestionarios.mdhaq.pintar(node, '');
});
['evaDolor', 'evaGlobal'].forEach(function (id) {
    globalThis.NexusCuestionarios.eva.configurar(document.getElementById(id));
});
