// REU-09.2A · Un único borrador de captura por pestaña. La consulta no lo sustituye.
(function () {
    'use strict';
    const rutas = {
        HubClinico_BorradorPrimeraVisita: 'primera_visita.html',
        HubClinico_BorradorSeguimiento: 'seguimiento.html'
    };
    const pagina = location.pathname.split('/').pop();
    const consulta = new URLSearchParams(location.search).has('consulta');
    const captura = !consulta && Object.values(rutas).includes(pagina);
    function pendiente() {
        const vivo = window.NexusBorradorReuma;
        if (vivo?.editado()) {
            const id = document.getElementById('idPaciente').value.trim();
            return { clave: vivo.clave(), ruta: pagina, cip: window.NexusIdentidadReuma?.pendiente() ? '' : id };
        }
        const turno = sessionStorage.getItem('nexus.reuma.turno');
        if (!turno) return null;
        for (const [clave, ruta] of Object.entries(rutas)) {
            const raw = sessionStorage.getItem(clave);
            if (!raw) continue;
            try {
                const d = JSON.parse(raw);
                if (d.v !== 1 || d.turno !== turno) continue;
                const carga = window.HubTools?.data?.perfilLibro?.()?.carga;
                if (carga && d.libro !== carga) continue;
                return { clave, ruta, cip: String(d.cip || '').trim(), manual: d.manual };
            } catch { /* No utilizar una ficha ilegible como origen clínico. */ }
        }
        return null;
    }
    function enPantalla() {
        const p = pendiente();
        if (p) return p;
        const campo = document.getElementById('idPaciente');
        return captura && campo?.readOnly && campo.value.trim()
            ? { ruta:pagina, cip:campo.value.trim() } : null;
    }
    function admite(id) {
        const p = enPantalla();
        return !p || !!p.cip && p.cip === String(id || '').trim();
    }
    function descartar(p) {
        if (window.NexusBorradorReuma && (!p || window.NexusBorradorReuma.clave() === p.clave)) {
            window.NexusBorradorReuma.borrar();
        } else if (p) sessionStorage.removeItem(p.clave);
        window.resetFormDirty?.();
        HubTools.currentPatient?.clear?.();
        sessionStorage.removeItem('nexus.reuma.consulta');
    }
    function cambiar(p) {
        if (!window.confirm('Hay una visita sin exportar. ¿Descartar el borrador y empezar otra visita?')) return false;
        descartar(p);
        return true;
    }
    const claveBusqueda = 'nexus.reuma.busquedaLateral';
    function buscarDesdeCaptura(cip) {
        if (!captura) return true;
        const borrador = pendiente();
        const actual = borrador || enPantalla() || HubTools.currentPatient?.get();
        const actualCip = actual?.cip ?? actual?.id;
        if (!actual || actualCip && actualCip === cip) return true;
        if (borrador && !window.confirm('Hay una visita sin exportar. ¿Descartar sus cambios y buscar al paciente seleccionado?')) return false;

        // La ficha rápida se abre con un formulario nuevo. Nunca cambia la identidad
        // mientras la captura anterior sigue abierta.
        sessionStorage.setItem(claveBusqueda, JSON.stringify({ ruta: pagina, cip }));
        descartar(borrador);
        document.getElementById('nxAvisoBorrador')?.remove();
        document.querySelector('main').inert = true;
        location.replace(location.pathname);
        return false;
    }
    function consumirBusqueda() {
        const raw = sessionStorage.getItem(claveBusqueda);
        if (!raw) return '';
        sessionStorage.removeItem(claveBusqueda);
        try {
            const busqueda = JSON.parse(raw);
            return captura && busqueda.ruta === pagina && typeof busqueda.cip === 'string' ? busqueda.cip : '';
        } catch { return ''; }
    }
    function navegar(url) {
        const p = pendiente();
        if (!p) return true;
        const ruta = new URL(url, location.href).pathname.split('/').pop();
        if (ruta === p.ruta || ruta === 'reuma_index.html') return true;
        if (Object.values(rutas).includes(ruta)) return cambiar(p);
        if (ruta === 'dashboard_paciente.html' && admite(HubTools.currentPatient?.get()?.id)) return true;
        if (ruta === 'dashboard_search.html' && p.cip) {
            HubTools.currentPatient.goTo('dashboard_paciente.html', p.cip);
            return false;
        }
        window.alert('Termina o descarta la visita en curso antes de salir a otra sección.');
        return false;
    }
    // Durante la captura solo el buscador lateral puede iniciar un cambio de paciente.
    let ultimo = null;
    function proteger() {
        const p = enPantalla();
        const clave = p ? p.ruta + ':' + p.cip : '';
        if (ultimo === clave) return;
        ultimo = clave;
        for (const id of ['patientSearch','patientId','dashboardSearchInput']) {
            if (captura && id === 'patientSearch') continue;
            const campo = document.getElementById(id);
            if (!campo) continue;
            if (p) {
                campo.value = '';
                campo.dispatchEvent(new Event('input'));
                campo.placeholder = p.cip || 'Visita sin CIP';
            } else if (campo.dataset.placeholderOriginal !== undefined) campo.placeholder = campo.dataset.placeholderOriginal;
            campo.disabled = !!p;
        }
        const boton = document.getElementById('dashboardSearchButton');
        if (boton) boton.disabled = !!p;
        document.getElementById('reuPendiente')?.remove();
        if (!p || captura) return;
        const campo = document.getElementById('patientSearch');
        const contenedor = campo?.closest('.nx-buscador') || campo?.parentElement;
        if (!contenedor) return;
        const nav = document.createElement('div');
        nav.id = 'reuPendiente';
        nav.className = 'nx-campo';
        function accion(etiqueta, hacer) {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'nx-boton nx-boton--secundario';
            b.textContent = etiqueta;
            b.addEventListener('click', hacer);
            nav.append(b);
        }
        accion('Volver a la visita', () => location.assign(p.ruta));
        if (p.cip && !consulta && window.HubTools?.currentPatient)
            accion('Ver ficha actual', () => showPatientResults(p.cip));
        accion('Descartar borrador', () => {
            if (!window.confirm('¿Descartar la visita en curso? Se perderán los cambios sin exportar.')) return;
            descartar(p);
            location.replace('reuma_index.html');
        });
        contenedor.after(nav);
    }
    function elegir(titulo, texto, opciones, cancelar) {
        const ventana = document.createElement('dialog');
        ventana.className = 'nx-dialogo';
        ventana.setAttribute('aria-labelledby','reuTituloDecision');
        const h = document.createElement('h2');
        h.className = 'nx-dialogo__titulo';
        h.id = 'reuTituloDecision';
        h.textContent = titulo;
        const info = document.createElement('p');
        info.className = 'nx-dialogo__texto';
        info.textContent = texto;
        const botones = document.createElement('div');
        botones.className = 'nx-dialogo__acciones';
        ventana.append(h, info, botones);
        function cerrar(accion) {
            ventana.close();
            ventana.remove();
            accion();
        }
        for (const [etiqueta, accion, clase] of opciones) {
            const b = document.createElement('button');
            b.className = 'nx-boton nx-boton--' + (clase || 'secundario');
            b.type = 'button';
            b.textContent = etiqueta;
            b.onclick = () => cerrar(accion);
            botones.append(b);
        }
        ventana.oncancel = ev => { ev.preventDefault(); cerrar(cancelar); };
        document.body.append(ventana);
        ventana.showModal();
    }
    document.addEventListener('DOMContentLoaded', () => {
        for (const el of document.querySelectorAll('#patientSearch,#patientId,#dashboardSearchInput'))
            el.dataset.placeholderOriginal = el.placeholder;
        proteger();
    });
    document.addEventListener('nx-formulario-listo', proteger);
    window.addEventListener('pagehide', () => {
        if (!sessionStorage.getItem('nexus.reuma.turno')) sessionStorage.removeItem('nexus.reuma.consulta');
    });
    window.ReumaEnCurso = Object.freeze({ pendiente, admite, descartar, navegar, proteger, elegir, captura, buscarDesdeCaptura, consumirBusqueda });
    // Enlace directo a otra captura o al panel de otro paciente.
    const p = pendiente();
    const parametro = new URLSearchParams(location.search).get('id');
    if (p && (['estadisticas.html','manage_professionals.html'].includes(pagina) || (captura && p.ruta !== pagina) || (parametro !== null && !admite(parametro)) ||
        (pagina === 'dashboard_paciente.html' && !admite(HubTools.currentPatient?.get()?.id)))) {
        document.documentElement.hidden = true;
        location.replace(p.ruta);
    }
})();
