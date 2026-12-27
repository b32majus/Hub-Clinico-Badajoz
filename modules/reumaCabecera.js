// REU-07. Un único propietario para la entrada de las dos visitas.
(function () {
    'use strict';
    const porId = id => document.getElementById(id);
    const primario = porId('diagnosticoPrimario');
    const secundario = porId('diagnosticoSecundario');
    const otro = porId('secundarioOtro');
    const situacion = porId('situacionDiagnostica');
    const perfil = HubTools.reumaProfile;
    const tarjetas = [...document.querySelectorAll('.biomarker-card')];
    const detalle = porId('anaDetalle');
    const titulo = porId('anaTitulo');
    const patron = porId('anaPatron');
    const dilucion = porId('anaDilucion');
    const actuales = () => perfil.admiteSituacion(HubTools.data.perfilLibro?.());
    const conocida = valor => [...primario.options].find(o => o.value && (o.value === valor || o.text === valor));
    let anterior = '';

    function actualizarSecundario() {
        for (const opcion of secundario.options) {
            opcion.disabled = !!primario.value && opcion.value === primario.value;
            opcion.hidden = opcion.disabled;
            if (opcion.disabled && opcion.selected) secundario.value = '';
        }
        const libre = secundario.value === '__otro';
        porId('secundarioDetalle').hidden = !libre;
        if (!libre) otro.value = '';
    }

    function actualizarSituacion() {
        const disponible = actuales();
        situacion.disabled = !disponible || !primario.value;
        porId('situacionAyuda').textContent = !disponible
            ? 'Para registrar la situación, carga la plantilla de revisión REU-07.'
            : !primario.value ? 'Selecciona primero el diagnóstico primario.' : '';
    }

    function actualizarBiomarcadores() {
        for (const tarjeta of tarjetas) {
            for (const boton of tarjeta.querySelectorAll('.biomarker-badge')) {
                boton.setAttribute('aria-pressed', String(boton.classList.contains('active')));
            }
        }
        const positivo = document.querySelector('.ana-btn.active')?.dataset.value === 'positivo';
        detalle.hidden = !positivo || !['les','sjogren'].includes(primario.value);
        if (detalle.hidden) titulo.value = patron.value = '';
        const personalizada = titulo.value === 'otro';
        porId('anaOtraDilucion').hidden = !personalizada;
        if (!personalizada) dilucion.value = '';
    }

    function reiniciarBiomarcadores() {
        for (const tarjeta of tarjetas) {
            tarjeta.querySelectorAll('.biomarker-badge').forEach(b => b.classList.toggle('active', b.dataset.value === 'no-analizado'));
        }
        actualizarBiomarcadores();
    }

    function adaptar(dx) {
        if (anterior && anterior !== dx) {
            situacion.value = '';
            reiniciarBiomarcadores();
        }
        anterior = dx;
        actualizarSecundario();
        actualizarSituacion();
        actualizarBiomarcadores();
    }

    function historial(datos) {
        reiniciarBiomarcadores();
        situacion.value = '';
        const literal = String(datos.diagnosticoSecundario ?? '');
        // Solo una etiqueta idéntica puede pasar por el selector sin reescribir el histórico.
        const opcion = [...primario.options].find(o => o.value && o.text === literal);
        secundario.value = opcion ? opcion.value : literal ? '__otro' : '';
        otro.value = opcion ? '' : literal;
        actualizarSecundario();
        const registro = porId('diagnosticoAnterior');
        const previo = datos.primarioPrevio;
        registro.textContent = [
            previo && 'Principal registrado · ' + (conocida(previo)?.text || previo),
            literal && 'Secundario · ' + literal,
            datos.situacionPrevia && 'Situación anterior · ' + datos.situacionPrevia,
            datos.fechaPrevia
        ].filter(Boolean).join('   ·   ');
        registro.hidden = !registro.textContent;
        const notas = datos.biomarcadoresRegistrados || {};
        for (const id of ['hlaB27','fr','apcc','ana']) {
            const tarjeta = porId(id + 'Container');
            tarjeta.querySelector('[data-previo]')?.remove();
            const textos = [notas[id]];
            if (id === 'ana') textos.push(notas.ANA_LES, notas.ANA_Sjogren);
            if (id === 'fr') textos.push(notas.FR_Sjogren);
            const texto = textos.filter(Boolean).join(' · ');
            if (!texto) continue;
            const nota = document.createElement('p');
            nota.dataset.previo = '';
            nota.className = 'nx-campo__ayuda';
            nota.textContent = texto;
            tarjeta.append(nota);
        }
    }

    function resultado(id) {
        const tarjeta = porId(id + 'Container');
        if (tarjeta.style.display === 'none') return 'ND';
        return normalizarEstado(tarjeta.querySelector('.biomarker-badge.active')?.dataset.value);
    }

    function recoger() {
        const opcion = conocida(secundario.value);
        const literal = secundario.value === '__otro' ? otro.value : opcion?.text || '';
        const razon = titulo.value === 'otro' ? (dilucion.value ? '1/' + dilucion.value : '') : titulo.value;
        const ana = detalle.hidden ? '' : [razon, patron.value].filter(Boolean).join(' · ');
        return {
            diagnosticoSecundario: literal,
            hlaB27: resultado('hlaB27'), fr: resultado('fr'), apcc: resultado('apcc'), ana: resultado('ana'),
            situacionDiagnostica: situacion.disabled ? '' : situacion.value,
            anaLes: primario.value === 'les' ? ana : '',
            anaSjogren: primario.value === 'sjogren' ? ana : '',
            frSjogren: '' // 461 solo se lee en históricos. El resultado actual va en FR (10).
        };
    }

    function validar() {
        if (secundario.value === '__otro' && !otro.value.trim()) return ['Especifica el otro diagnóstico o retira la selección'];
        if (secundario.value === '__otro' && conocida(otro.value.trim())?.value === primario.value)
            return ['Revisa el diagnóstico secundario repetido'];
        if (!detalle.hidden && titulo.value === 'otro' && !/^[1-9]\d{0,6}$/.test(dilucion.value))
            return ['Indica la dilución de ANA o retira «Otro título»'];
        return [];
    }

    function iniciar() {
        for (const o of primario.options) if (o.value) secundario.add(new Option(o.text, o.value));
        secundario.add(new Option('Otro diagnóstico documentado', '__otro'));
        for (const valor of perfil.situaciones) situacion.add(new Option(valor, valor));
        secundario.addEventListener('change', actualizarSecundario);
        titulo.addEventListener('change', actualizarBiomarcadores);
        for (const tarjeta of tarjetas) {
            const nombre = tarjeta.querySelector('.biomarker-name').textContent;
            for (const boton of tarjeta.querySelectorAll('.biomarker-badge')) {
                boton.setAttribute('aria-label', nombre + ' · ' + boton.title);
                boton.addEventListener('click', () => {
                    const retirar = boton.classList.contains('active');
                    tarjeta.querySelectorAll('.biomarker-badge').forEach(b =>
                        b.classList.toggle('active', retirar ? b.dataset.value === 'no-analizado' : b === boton));
                    actualizarBiomarcadores();
                });
            }
        }
        adaptar(primario.value);
    }
    HubTools.cabeceraReuma = Object.freeze({ iniciar, adaptar, historial, recoger, validar, actualizarBiomarcadores });
})();
