// REU-09.6. Presentación de la visita en curso. La consulta conserva el acto registrado.
(function () {
    'use strict';

    function tono(tipo, cat, etiquetaOriginal) {
        if (!cat || cat.categoria === 'unknown') return 'neutro';
        // Estas calculadoras deciden antes de redondear. Respetar su leyenda
        // cuando la cifra se muestra con un decimal (p. ej. SDAI o RAPID3).
        if (etiquetaOriginal) {
            if (/^(?:Casi )?Remisi[oó]n\b|^Actividad Baja\b/.test(etiquetaOriginal)) return 'verde';
            if (/^Actividad Moderada\b/.test(etiquetaOriginal)) return 'naranja';
            if (/^Actividad Alta\b/.test(etiquetaOriginal)) return 'fucsia';
            return 'neutro';
        }
        // La tercera banda ASDAS es Alta. En DAS28 sí es Moderada.
        if (cat.categoria === 'moderate') return tipo === 'asdas' ? 'fucsia' : 'naranja';
        if (['remission', 'low', 'good'].includes(cat.categoria)) return 'verde';
        if (['high', 'poor'].includes(cat.categoria)) return 'fucsia';
        return 'neutro';
    }

    function preparar(campo, leyenda, tipo) {
        if (campo.parentElement.classList.contains('reu-indice')) return campo.parentElement;
        const caja = document.createElement('div');
        caja.className = 'reu-indice';
        caja.dataset.escala = tipo;
        const contenedor = campo.parentElement;
        campo.before(caja);
        caja.append(campo);
        if (leyenda) {
            // Solo retirar el rótulo redundante. La nota de conversión de PCR
            // y las explicaciones de los dominios siguen en su ubicación.
            const grupo = leyenda.parentElement;
            if (grupo !== contenedor && grupo.matches('.nx-campo, .dapsa-categoria-feedback')) {
                grupo.classList.add('reu-indice-duplicado');
            }
            if (tipo === 'cdai' || tipo === 'sdai') {
                // El valor contractual ya incluye cifra y texto.
                leyenda.classList.add('reu-indice-duplicado');
            } else {
                caja.append(leyenda);
                if (!leyenda.hasAttribute('role')) caja.setAttribute('role', 'status');
                campo.setAttribute('aria-describedby', leyenda.id);
            }
        }
        return caja;
    }

    function actualizar(campo, leyenda, tipo, cat, original) {
        if (!campo || document.documentElement.classList.contains('reu-consulta')) return;
        const caja = tipo === 'rapid3' ? campo.closest('.rapid3-resultado-box') : preparar(campo, leyenda, tipo);
        if (!caja) return;
        caja.classList.add('reu-indice');
        caja.dataset.tono = tono(tipo, cat, original);
        const vacio = tipo === 'rapid3' ? !campo.textContent.trim() : !campo.value.trim();
        caja.classList.toggle('reu-indice-vacio', vacio);
        if (vacio && tipo !== 'rapid3' && tipo !== 'dapsa' && !campo.hasAttribute('placeholder')) {
            campo.placeholder = '—';
        }
        if (tipo === 'cdai' || tipo === 'sdai') campo.title = original || '';
    }

    function indiceDeDominios(campo, tipo) {
        if (!campo || document.documentElement.classList.contains('reu-consulta')) return;
        const id = tipo + 'Categoria';
        let leyenda = document.getElementById(id);
        if (!leyenda) {
            leyenda = document.createElement('span');
            leyenda.className = 'indice-categoria';
            leyenda.id = id;
            campo.after(leyenda);
        }
        const valor = campo.value.trim();
        const cat = HubTools.scores.categorizeScore(valor ? Number(valor) : null, tipo);
        leyenda.textContent = cat.categoria === 'unknown' ? '' : cat.label;
        actualizar(campo, leyenda, tipo, cat);
    }

    HubTools.indicadores = { actualizar, indiceDeDominios, tono };
})();
