// El CIP tecleado solo pasa al borrador y a las salidas tras resolver el cambio.
// La identidad confirmada vive en la instancia de la visita, nunca en otra clave.
(function () {
    'use strict';
    const campo = document.getElementById('idPaciente');
    if (!campo) return;
    const cip = () => campo.value.trim();
    let original = '';
    let saliendo = false;
    let listo = false;
    const salidas = '#btnExportarTXT, #btnEstructurarCSV, #btnSolicitudFH';
    const dialogo = document.createElement('dialog');
    dialogo.id = 'decisionCip';
    dialogo.setAttribute('aria-labelledby', 'tituloDecisionCip');
    dialogo.setAttribute('aria-describedby', 'textoDecisionCip');
    dialogo.innerHTML = '<h2 id="tituloDecisionCip">¿A quién corresponden los datos?</h2>' +
        '<p id="textoDecisionCip"></p><div>' +
        '<button type="button" class="action-btn" data-cip="cancelar" autofocus>Cancelar</button>' +
        '<button type="button" class="action-btn primary-btn" data-cip="rectificar">Rectificar CIP de la misma persona</button>' +
        '<button type="button" class="action-btn warning-btn" data-cip="nuevo">Descartar y abrir ficha vacía</button></div>';
    document.body.appendChild(dialogo);
    function fijar() {
        original = cip();
        listo = true;
    }
    function pendiente() {
        return saliendo || dialogo.open || (!!original && cip() !== original);
    }
    function resolver() {
        if (!listo || saliendo || dialogo.open) return;
        if (!original) return fijar();
        if (cip() === original || !cip()) return;
        dialogo.querySelector('p').textContent = 'Has cambiado el CIP de ' + original + ' a ' + cip() +
            '. Rectifica solo si es la misma persona. Para otro paciente, descarta esta ficha y vuelve a introducir el CIP.';
        dialogo.showModal();
    }
    function cancelar() {
        campo.value = original;
        dialogo.close();
        campo.focus();
    }
    dialogo.addEventListener('cancel', event => {
        event.preventDefault();
        cancelar();
    });
    dialogo.addEventListener('click', event => {
        const accion = event.target.dataset.cip;
        if (!accion) return;
        event.stopPropagation();
        if (accion === 'cancelar') return cancelar();
        window.retireInFlightTxtGateResult();
        window.invalidateTxtExportDone();
        if (accion === 'nuevo') {
            saliendo = true;
            window.resetFormDirty?.();
            window.NexusBorradorReuma.borrar();
            window.HubTools.currentPatient.clear();
            window.location.replace(window.location.pathname);
            return;
        }
        if (accion === 'rectificar' && cip()) {
            // No arrastrar historial ni punteros de una identidad anterior.
            window.HubTools.currentPatient.clear();
            fijar();
            dialogo.close();
            campo.dispatchEvent(new Event('input', { bubbles: true }));
            window.NexusBorradorReuma.guardar();
        }
    });
    campo.addEventListener('change', resolver);
    campo.addEventListener('focus', () => { if (listo && !original) fijar(); });
    document.addEventListener('click', event => {
        if (!event.target.closest?.(salidas)) return;
        if (!listo || pendiente()) {
            event.preventDefault();
            event.stopImmediatePropagation();
            if (!cip()) campo.reportValidity();
            resolver();
        } else if (!original) fijar();
    }, true);
    campo.addEventListener('input', () => {
        campo.setCustomValidity(original && !cip() ? 'Indica el CIP de esta ficha o pulsa Nuevo paciente.' : '');
    });
    window.NexusIdentidadReuma = Object.freeze({ fijar, pendiente });
})();
