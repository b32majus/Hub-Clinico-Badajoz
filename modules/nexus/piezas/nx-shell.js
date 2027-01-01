// #956 tramo 5 (ADR-010 §3, ADR-009 R5 y R10): <nx-shell>, la barra lateral común.
// Va en el DOM de la página (sin sombra), dentro del marco:
//
// <div class="nx-marco">
//   <nx-shell modulo="farmacia" raiz="">
//     …bloques propios del módulo (profesional, buscador, estado de datos), opcional…
//   </nx-shell>
//   <main class="nx-marco__contenido">…</main>
// </div>
//
// modulo: clave de MENUS (menus.js); sin él, solo se listan los módulos (la Home).
// raiz: ruta de la página a la raíz del sitio ("" en la raíz, "../" un nivel más abajo).
// pagina: página actual; por defecto, el último tramo de la URL. Marca el enlace con aria-current="page".
//
// Los bloques propios del módulo se conservan tal cual (mismos id) en .nx-shell__extra.
// «Otros módulos» sale del perfil del hospital (deployment-manifest.json de la Home): solo los
// activos y disponibles; si no se puede leer, no se enseña ninguno.
// «Terminar» (R5): lanza «nx-terminar» (cancelable: la página puede impedirlo si hay cambios sin
// guardar), pide confirmación, cierra las copias activas del turno tras advertir sobre los cambios sin exportar.
// No borra el Excel en disco, preferencias visuales ni claves de otras aplicaciones.

import { MENUS } from '../menus.js?v=5e410346_7591';
import { VERSION_SITIO } from '../version.js?v=6cead872620f';
import { confirmar, avisar } from '../avisos.js?v=6e8839986b88';

export const CLAVE_PROFESIONAL = 'hubSelectedProfessional';
export const RUTA_MANIFIESTO = 'data/platform/home/deployment-manifest.json';
const INICIO = 'index.html';
const PAGINA_VALIDA = /^[a-z0-9_]+\.html$/;

function crear(etiqueta, clase, texto) {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto !== undefined) nodo.textContent = texto;
    return nodo;
}

function icono(clase) {
    const i = document.createElement('i');
    i.className = `fas ${clase} nx-shell__icono`;
    i.setAttribute('aria-hidden', 'true');
    return i;
}

// La duplicación nativa copia el almacenamiento de sesión. El identificador del canal
// se crea tras el acceso, nunca por nombre, paciente o libro. No se guarda fuera de la pestaña.
const CLAVE_CIERRE = 'nexus.turno.cierre';
function coordinarCierre(raiz, soloEscuchar = false) {
    let canal;
    let id;
    const profesional = document.getElementById('currentProfessional');
    const observador = new MutationObserver(conectar);
    function conectar() {
        if (canal || typeof BroadcastChannel !== 'function') return;
        try {
            id = sessionStorage.getItem(CLAVE_CIERRE);
            if (!id) {
                if (soloEscuchar) return;
                const claves = Object.keys(sessionStorage);
                if (!claves.includes('nexus.reuma.turno') && !claves.includes('promueve.fh.profesional.sesion')) return;
                id = crypto.getRandomValues(new Uint32Array(4)).join('-');
                sessionStorage.setItem(CLAVE_CIERRE, id);
            }
            if (!/^\d{1,10}(-\d{1,10}){3}$/.test(id)) return;
            canal = new BroadcastChannel('nexus.cierre.' + id);
            canal.onmessage = event => {
                if (event.data !== 'terminar') return;
                try {
                    if (sessionStorage.getItem(CLAVE_CIERRE) !== id) return;
                    cerrarTurno();
                    volverAlInicio(raiz);
                } catch {
                    avisar('No se pudo finalizar el turno. Cierra esta pestaña antes de entregar el puesto.', { tipo: 'error' });
                }
            };
            observador.disconnect();
        } catch { /* Si el canal no está disponible, avisar antes del cierre local. */ }
    }
    if (profesional) observador.observe(profesional, { childList: true });
    conectar();
    // Atrás no debe reactivar una copia congelada antes del cierre.
    window.addEventListener('pageshow', event => {
        if (event.persisted) location.reload();
    });
    window.addEventListener('pagehide', () => {
        observador.disconnect();
        canal?.close();
    }, { once: true });
    return () => {
        conectar();
        return canal;
    };
}

// La portada mantiene el turno al cambiar de módulo. Solo una copia ya abierta
// necesita recibir el cierre, sin añadir datos de sesión al modelo de la portada.
export function escucharCierreEnInicio() {
    coordinarCierre('', true);
}

function volverAlInicio(raiz) {
    // R17 mantiene el libro grande en el marco exterior. Abandonar también ese marco.
    const destino = new URL(raiz + INICIO, document.baseURI);
    if (window.frameElement && window.parent.location.pathname.endsWith('/modules/r17/sesion.html')) {
        window.parent.location.replace(destino.href);
    } else {
        location.replace(destino.href);
    }
}

// Lista cerrada de datos de trabajo. Revisar junto al manual técnico 06.
const DATOS_TURNO = [
    CLAVE_CIERRE, 'nexus.reuma.consulta', 'nexus.reuma.busquedaLateral',
    CLAVE_PROFESIONAL, 'nexus.reuma.turno', 'promueve.fh.profesional.sesion',
    'HubClinico_PacienteActual', 'HubClinico_PrebiologicoActual',
    'HubClinico_BorradorPrimeraVisita', 'HubClinico_BorradorSeguimiento',
    'hubClinicoDB', 'hubClinicoDB_loadTime', 'hubClinicoDB_limited',
    'promueve.fh.currentPatientPointer.v1', 'promueve.fh.currentPatientSession.v1',
    'promueve.fh.pendingSearch.v1', 'HubClinico_LibroFarmacia', 'fh-continuidad-demo-pendiente',
    'farmaciaDemo.enfermeriaImport', 'farmaciaDemo.farmaciaImport', 'farmaciaDemo.multitreatment.v2',
    'farmacia_drug_snapshot', 'farmacia_drug_snapshot_registry_v2'
];

function cerrarTurno() {
    window.NexusBorradorReuma?.borrar();
    for (const key of DATOS_TURNO) sessionStorage.removeItem(key);
    for (const key of Object.keys(sessionStorage)) {
        if (key.startsWith('HubClinico_Prebiologic_')) sessionStorage.removeItem(key);
    }
    // Migración del selector anterior. Nunca se lee el nombre persistente.
    try { localStorage.removeItem(CLAVE_PROFESIONAL); } catch { /* No impedir el cierre de sesión. */ }
    document.getElementById('nxAvisoBorrador')?.remove();
    window.resetFormDirty?.();
}

export class NxShell extends HTMLElement {
    #armado = false;
    #canal;

    connectedCallback() {
        if (this.#armado) return;
        this.#armado = true;
        const raiz = this.getAttribute('raiz') || '';
        const modulo = MENUS[this.getAttribute('modulo')] ? this.getAttribute('modulo') : '';
        const menu = modulo ? MENUS[modulo] : null;
        const pagina = this.getAttribute('pagina') || location.pathname.split('/').pop() || INICIO;
        const propios = [...this.childNodes].filter((n) => n.nodeType === Node.ELEMENT_NODE);

        const marca = crear('a', 'nx-shell__marca');
        marca.href = raiz + INICIO;
        marca.append(crear('span', 'nx-shell__producto', menu ? menu.producto : 'NEXus'), crear('span', 'nx-shell__modulo', menu ? menu.titulo : 'Inicio'));

        const nav = crear('nav', 'nx-shell__nav');
        nav.setAttribute('aria-label', menu ? `Menú de ${menu.titulo}` : 'Módulos');
        for (const seccion of menu ? menu.secciones : []) {
            nav.append(this.#seccion(seccion.titulo, seccion.enlaces.map((e) => ({ ...e, href: raiz + e.href, actual: e.href === pagina }))));
        }

        const version = crear('p', 'nx-shell__version');
        version.append(crear('span', '', `Versión ${VERSION_SITIO}`));
        const terminar = crear('button', 'nx-boton nx-boton--secundario nx-shell__terminar');
        terminar.type = 'button';
        terminar.append(icono('fa-sign-out-alt'), document.createTextNode('Terminar'));
        terminar.addEventListener('click', () => this.#terminar(raiz));
        const pie = crear('div', 'nx-shell__pie');
        pie.append(version, terminar);

        const partes = [marca];
        if (propios.length) {
            const extra = crear('div', 'nx-shell__extra');
            extra.append(...propios);
            partes.push(extra);
        }
        partes.push(nav, pie);
        this.replaceChildren(...partes);
        this.#canal = coordinarCierre(raiz);
        this.#otrosModulos(raiz, modulo, nav, version);
    }

    #seccion(titulo, enlaces) {
        const id = `nx-shell-${titulo.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')}`;
        const seccion = crear('div', 'nx-shell__seccion');
        const cabecera = crear('h2', 'nx-shell__titulo', titulo);
        cabecera.id = id;
        const lista = crear('ul', 'nx-shell__lista');
        lista.setAttribute('aria-labelledby', id);
        for (const e of enlaces) {
            const a = crear('a', 'nx-shell__enlace');
            a.href = e.href;
            a.setAttribute('data-nav-link', '');
            if (e.actual) a.setAttribute('aria-current', 'page');
            a.append(icono(e.icono), crear('span', '', e.texto));
            const li = document.createElement('li');
            li.append(a);
            lista.append(li);
        }
        seccion.append(cabecera, lista);
        return seccion;
    }

    async #otrosModulos(raiz, modulo, nav, version) {
        let manifiesto;
        try {
            const respuesta = await fetch(raiz + RUTA_MANIFIESTO, { cache: 'no-cache' });
            if (!respuesta.ok) return;
            manifiesto = await respuesta.json();
        } catch {
            return;
        }
        const sitio = manifiesto && manifiesto.display && typeof manifiesto.display.siteName === 'string' ? manifiesto.display.siteName : '';
        if (sitio) version.prepend(crear('span', '', sitio));
        const modulos = Array.isArray(manifiesto && manifiesto.modules) ? manifiesto.modules : [];
        const enlaces = modulos
            .filter((m) => m && m.enabled === true && m.available === true && m.moduleId !== modulo
                && typeof m.entryPath === 'string'
                && (m.moduleId === 'enfermeria'
                    ? m.entryPath === 'enfermeria/index.html'
                    : PAGINA_VALIDA.test(m.entryPath)))
            .map((m) => {
                const propio = MENUS[m.moduleId];
                const texto = propio ? propio.titulo : String(m.label || m.moduleId);
                return { texto, href: raiz + m.entryPath, icono: propio ? propio.icono : 'fa-th-large', actual: false };
            });
        if (enlaces.length) nav.append(this.#seccion(modulo ? 'Otros módulos' : 'Módulos', enlaces));
    }

    async #terminar(raiz) {
        const seguir = this.dispatchEvent(new CustomEvent('nx-terminar', { bubbles: true, cancelable: true }));
        if (!seguir) return;
        const canal = this.#canal();
        const alcance = canal
            ? 'Se cerrará este turno en esta pestaña y en sus copias activas. Revisa las demás pestañas antes de entregar el puesto.'
            : 'Solo se cerrará esta pestaña. Cierra también las demás antes de entregar el puesto.';
        const si = await confirmar({
            titulo: '¿Terminar en este ordenador?',
            texto: alcance + ' Se perderán los borradores y los cambios sin exportar de las pestañas que se cierren. Los archivos originales no se modifican.',
            aceptar: 'Terminar',
            cancelar: 'Seguir aquí',
        });
        if (!si) return;
        try {
            cerrarTurno();
        } catch {
            avisar('No se pudo cerrar el trabajo. Cierra la pestaña antes de cambiar de profesional.', { tipo: 'error' });
            return;
        }
        try {
            canal?.postMessage('terminar');
        } catch {
            avisar('No se pudo avisar a las copias del turno. Cierra las demás pestañas antes de entregar el puesto.', { tipo: 'error' });
        }
        volverAlInicio(raiz);
    }
}

if (!customElements.get('nx-shell')) customElements.define('nx-shell', NxShell);
