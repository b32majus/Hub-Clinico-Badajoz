// Organización visual compartida por primera visita, seguimiento y consulta.
// Mover los controles originales mantiene su valor, listeners y clave de exportación.
(() => {
    'use strict';
    const id = key => document.getElementById(key);
    const contenido = key => id(key).closest('.collapsible-content');
    function crear(tag, clase, texto) {
        const el = document.createElement(tag);
        el.className = clase;
        if (texto) el.textContent = texto;
        return el;
    }
    function icono(tipo) {
        const i = crear('i', 'fas fa-' + tipo);
        i.setAttribute('aria-hidden', 'true');
        return i;
    }
    function cabecera(destino, tipo) {
        const titulo = destino.parentElement.querySelector('.header-icon-text');
        titulo.querySelector('i')?.remove();
        titulo.prepend(icono(tipo), ' ');
    }
    function bloque(destino, titulo, tipo, campos) {
        const panel = crear('div', 'indices-apartado reu-distribucion');
        const nombre = crear('h5', '', titulo);
        nombre.prepend(icono(tipo));
        const grid = crear('div', 'nx-formulario nx-formulario--estirar nx-formulario--alinear-abajo');
        panel.append(nombre, grid);
        destino.append(panel);
        for (const key of campos) grid.append(typeof key === 'string' ? id(key).closest('.nx-campo') : key);
        return grid;
    }
    const les = contenido('lesCutaneo');
    const seguimiento = !!id('T3_LES_Evolucion_Renal');
    const prefijo = seguimiento ? 'T3_LES_Evolucion_' : 'T3_LES_Historia_';
    const anterior = id(prefijo + 'Renal').closest('.indices-apartado');
    const original = les.querySelector('.manifestations-grid');
    const lista = bloque(les, seguimiento ? 'Exploración y evolución' : 'Exploración y antecedentes', 'stethoscope', []);
    lista.className = 'reu-organos';
    const titulos = crear('div', 'reu-organo reu-organo-cabecera');
    titulos.setAttribute('aria-hidden','true');
    for (const texto of ['Órgano', 'Hoy', seguimiento ? 'Evolución' : 'Antecedentes']) {
        titulos.append(crear('span','nx-campo__etiqueta',texto));
    }
    lista.append(titulos);
    for (const actual of original.querySelectorAll('select[data-manifestacion]')) {
        const otro = id(prefijo + actual.id.slice(3));
        const nombre = actual.labels[0].textContent.trim();
        const fila = crear('div', 'reu-organo');
        fila.append(crear('strong', '', nombre));
        for (const [control, texto] of [[actual,'Hoy'],[otro,seguimiento ? 'Evolución' : 'Antecedentes']]) {
            control.labels[0].classList.add('nx-solo-lector');
            control.setAttribute('aria-label', nombre + ' · ' + texto);
            fila.append(control.closest('.nx-campo'));
        }
        lista.append(fila);
    }
    original.remove();
    anterior.remove();
    lista.after(id('lesManifestacionesDescripcion').closest('.nx-campo'));
    cabecera(contenido('sliccAcrSdi'), 'clipboard-check');
    const historia = contenido(seguimiento ? 'T3_LES_Brote_Intervalo' : 'T3_LES_Fecha_Diagnostico');
    cabecera(historia, 'history');
    const datos = historia.querySelector('.nx-formulario');
    bloque(historia, seguimiento ? 'Evolución clínica' : 'Antecedentes de LES','history',[...datos.children]);
    datos.remove();
    const inmuno = contenido('antiDnaLes');
    bloque(inmuno, 'Autoanticuerpos', 'dna', ['antiDnaLes','antiSmLes','antiRoLes','antiLaLes']);
    bloque(inmuno, 'Complemento', 'tint', ['complementoC3','complementoC4']);
    bloque(contenido('evaDolorLes'), 'Valoración del paciente', 'heartbeat',
        ['evaDolorLes','evaFatigaLes','evaGlobalLes']).after(id('calidadVidaComentarioLes').closest('.nx-campo'));
    const sintomas = contenido('evaSequedadOral');
    cabecera(sintomas, 'heartbeat');
    sintomas.querySelectorAll(':scope > h5').forEach(t => t.remove());
    bloque(sintomas,'Síntomas orales','tint',['evaSequedadOral','T3_SJ_Sintomas_Orales']);
    bloque(sintomas,'Síntomas oculares','eye',['evaSequedadOcular','T3_SJ_Sintomas_Oculares']);
    bloque(sintomas,'Impacto hoy','heartbeat',['evaFatigaSjogren','evaDolorSjogren','evaGlobalSjogren']);
    bloque(sintomas,'ESSPRI','clipboard-list',['esspriSequedad','esspriFatiga','esspriDolor','esspriResult']);
    const sj = contenido('sjogrenGlandular');
    const manifestaciones = sj.querySelector('.manifestations-grid');
    bloque(sj,'Manifestaciones clínicas','stethoscope',[...manifestaciones.children])
        .after(id('sjogrenManifestacionesDescripcion').closest('.nx-campo'));
    manifestaciones.remove();
    const pruebas = contenido('antiRoSjogren');
    bloque(pruebas, 'Inmunología', 'flask', ['antiRoSjogren','antiLaSjogren','complementoC3Sjogren','complementoC4Sjogren','crioglobulinasSjogren','proteinogramaSjogren']);
    bloque(pruebas, 'Estudio glandular', 'microscope', ['biopsiaGlandulaSalival','flujoSalival','ecografiaGlandular']);
    cabecera(contenido('essdaiConstitutional'), 'chart-line');
    if (seguimiento) {
        const intervalo = contenido('T3_SJ_Cambios_Orales');
        cabecera(intervalo,'history');
        const grupos = [...intervalo.querySelectorAll(':scope > .nx-campo')];
        bloque(intervalo,'Evolución clínica','chart-line',grupos.slice(0,4));
        bloque(intervalo,'Cuidados y coordinación','hands-helping',grupos.slice(4));
    }
    const ojos = contenido('T3_SJ_Schirmer_OD_Estado');
    cabecera(ojos,'eye');
    for (const grupo of ojos.querySelectorAll('.manifestations-grid')) {
        const titulo = grupo.previousElementSibling;
        const filas = bloque(ojos,titulo.textContent,'eye', [...grupo.children]);
        filas.className = 'reu-ojos';
        for (const fila of filas.children) {
            fila.className = 'nx-formulario nx-formulario--alinear-abajo';
            for (const label of fila.querySelectorAll('label')) {
                label.control.setAttribute('aria-label',label.textContent);
                label.textContent = label.textContent.split(' · ')[0];
            }
        }
        titulo.remove();
        grupo.remove();
    }
})();
