(function () {
    'use strict';

    const PATIENT_ID_REGEX = /^(ESP|APS|AR)-\d{4}-\d{3}$/i;

    // Frozen observable copies (PART 5). Pending text lives only in #searchStatusMsg;
    // every outcome message keeps using #searchErrorMsg with its `visible` class.
    const PENDING_LISTING = 'Cargando pacientes…';
    const PENDING_SUBMIT = 'Buscando paciente…';
    const FAIL_CLOSED_UNAVAILABLE = 'No hay datos cargados. Carga el Excel para consultar pacientes.';
    const FAIL_CLOSED_ERROR = 'No se pudo consultar los pacientes. Inténtalo de nuevo.';
    const EMPTY_TERM = 'Introduce un ID o nombre de paciente.';
    const NO_MATCH = 'No hay coincidencias. Usa el formato ESP/APS/AR-AAAA-### o el nombre completo.';

    // Monotonically increasing guard: the submit token is bumped on every submit and
    // on every edit, so a superseded or late response renders nothing and never navigates.
    let submitToken = 0;

    function getElements() {
        return {
            input: document.getElementById('dashboardSearchInput'),
            button: document.getElementById('dashboardSearchButton'),
            error: document.getElementById('searchErrorMsg'),
            status: document.getElementById('searchStatusMsg')
        };
    }

    function getPort() {
        if (typeof window.ReumaPatientReadPort?.getPort === 'function') {
            return window.ReumaPatientReadPort.getPort();
        }
        return null;
    }

    function showError(message, elements) {
        if (elements.error) {
            elements.error.textContent = message;
            elements.error.classList.add('visible');
        }
    }

    function clearError(elements) {
        if (elements.error) {
            elements.error.textContent = '';
            elements.error.classList.remove('visible');
        }
    }

    function setStatus(message, elements) {
        if (elements.status) {
            elements.status.textContent = message || '';
        }
    }

    function setBusy(busy, elements) {
        if (elements.button) {
            elements.button.disabled = busy;
        }
    }

    function resolveNotFoundCopy(term, reason) {
        if (reason === 'id_not_found' || (reason !== 'no_match' && PATIENT_ID_REGEX.test(term))) {
            return `No se encontró el paciente ${term}. Verifica el ID.`;
        }
        return NO_MATCH;
    }

    function resolveAmbiguousCopy(total, candidates) {
        const list = Array.isArray(candidates) ? candidates : [];
        const options = list.slice(0, 3).map(patient => `${patient.id} · ${patient.nombre}`).join(', ');
        // The port's `total` is the true match count; candidates stay capped at 3 examples.
        const count = Number.isFinite(total) ? total : list.length;
        return `Se encontraron ${count} pacientes. Especifica el ID. Ejemplos: ${options}`;
    }

    function navigateToDashboard(patient) {
        // #940: el CIP nunca va en la dirección; el paciente actual vive en
        // HubTools.currentPatient y la página se pide por su nombre.
        HubTools.currentPatient.goTo('dashboard_paciente.html', patient.id, patient.patologia || '');
    }

    // La lista de sugerencias se lee una sola vez por carga (y se rehace al
    // cargar otra BD): mientras llega, la página lo dice en #searchStatusMsg.
    let listingPromise = null;

    function listPatientsForSuggestions() {
        if (!listingPromise) {
            const port = getPort();
            listingPromise = !port ? Promise.resolve([]) : Promise.resolve()
                .then(() => port.listPatients())
                .then(result => (result && result.status === 'ok' && Array.isArray(result.patients)) ? result.patients : [])
                .catch(() => []);
        }
        return listingPromise;
    }

    // Un solo buscador de pacientes (#1115): el mismo combobox de Reuma.
    function connectSuggestions(elements) {
        const input = document.getElementById('dashboardSearchInput');
        const buscador = window.NexusBuscadorPacientes;
        if (!input) return;
        setStatus(PENDING_LISTING, elements);
        listPatientsForSuggestions().then(() => {
            if (elements.status && (elements.status.textContent || '').trim() === PENDING_LISTING) setStatus('', elements);
        });
        if (!buscador || typeof buscador.conectarCampo !== 'function') return;
        buscador.conectarCampo(input, {
            obtenerPacientes: listPatientsForSuggestions,
            id: patient => patient.id,
            nombre: patient => patient.nombre,
            etiqueta: patient => patient.patologia || '',
            alElegir: patient => navigateToDashboard(patient)
        });
        document.addEventListener('databaseLoaded', () => { listingPromise = null; });
    }

    function focusAndSelect(input) {
        input.focus();
        input.select();
    }

    async function handleSearch() {
        const elements = getElements();
        const { input } = elements;
        if (!input) return;

        const rawValue = (input.value || '').trim();
        clearError(elements);

        if (!rawValue) {
            showError(EMPTY_TERM, elements);
            input.focus();
            return;
        }

        const token = ++submitToken;
        setStatus(PENDING_SUBMIT, elements);
        setBusy(true, elements);

        const port = getPort();
        let result;
        if (!port) {
            result = { status: 'unavailable' };
        } else {
            try {
                result = await port.resolvePatient(rawValue);
            } catch (error) {
                result = { status: 'error' };
            }
        }

        if (token !== submitToken) return;

        setStatus('', elements);
        setBusy(false, elements);

        const status = result && result.status;

        if (status === 'ok' && result.patient) {
            navigateToDashboard(result.patient);
            return;
        }

        if (status === 'ambiguous') {
            showError(resolveAmbiguousCopy(result.total, result.candidates), elements);
            focusAndSelect(input);
            return;
        }

        if (status === 'not_found') {
            showError(resolveNotFoundCopy(rawValue, result.reason), elements);
            focusAndSelect(input);
            return;
        }

        if (status === 'error' && result.error_code === 'empty_term') {
            showError(EMPTY_TERM, elements);
            input.focus();
            return;
        }

        showError(status === 'error' ? FAIL_CLOSED_ERROR : FAIL_CLOSED_UNAVAILABLE, elements);
        focusAndSelect(input);
    }

    function invalidatePending(elements) {
        // Any edit supersedes an in-flight resolution.
        submitToken += 1;
        clearError(elements);
        setStatus('', elements);
        setBusy(false, elements);
    }

    document.addEventListener('DOMContentLoaded', () => {
        const elements = getElements();
        const { input, button } = elements;
        if (!input || !button) {
            console.error('dashboard_search: elementos del formulario no encontrados.');
            return;
        }

        connectSuggestions(elements);

        button.addEventListener('click', handleSearch);
        input.addEventListener('keydown', event => {
            if (event.key === 'Enter' && !event.defaultPrevented) {
                event.preventDefault();
                handleSearch();
            }
        });
        input.addEventListener('input', () => invalidatePending(elements));

        clearError(elements);
        input.focus();
    });
})();
