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
        situacion.disabled = !primario.value;
        porId('situacionAyuda').textContent = primario.value ? '' : 'Selecciona primero el diagnóstico primario.';
    }

    function actualizarBiomarcadores() {
        for (const tarjeta of tarjetas) {
            for (const boton of tarjeta.querySelectorAll('.biomarker-badge')) {
                boton.setAttribute('aria-pressed', String(boton.classList.contains('active')));
            }
        }
        avisarDiscordancia();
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
            olvidarReferencias();
            situacion.value = '';
            reiniciarBiomarcadores();
        }
        anterior = dx;
        actualizarSecundario();
        actualizarSituacion();
        actualizarBiomarcadores();
    }

    // La referencia pertenece al acto de origen. HLA-B27 se muestra marcado sin generar una medición nueva.
    const inmunologia = {
        les: {
            antiDnaLes: 'Anti_DNA', antiSmLes: 'Anti_Sm', antiRoLes: 'Anti_Ro', antiLaLes: 'Anti_La',
            complementoC3: 'C3', complementoC4: 'C4'
        },
        sjogren: {
            antiRoSjogren: 'Anti_Ro_Sjogren', antiLaSjogren: 'Anti_La_Sjogren',
            complementoC3Sjogren: 'C3_Sjogren', complementoC4Sjogren: 'C4_Sjogren',
            crioglobulinasSjogren: 'Crioglobulinas', proteinogramaSjogren: 'Proteinograma'
        }
    };
    const carga = () => HubTools.data?.perfilLibro?.()?.carga;
    let referencia = null;

    function olvidarReferencias() {
        if (referencia?.estable) {
            for (const b of document.querySelectorAll('.hla-btn')) {
                b.classList.toggle('active', b.dataset.value === 'no-analizado');
                b.setAttribute('aria-pressed',String(b.classList.contains('active')));
            }
        }
        referencia = null;
        document.querySelectorAll('[data-previo-reuma]').forEach(n => n.remove());
        porId('diagnosticoAnterior').hidden = true;
        porId('diagnosticoAnterior').textContent = '';
    }

    function anaPrevio() {
        return !!referencia?.ana && referencia.dx === primario.value && referencia.carga === carga() &&
            referencia.cip === porId('idPaciente').value.trim() && referencia.cip === HubTools.currentPatient?.get()?.id;
    }

    function nota(destino, texto, alerta = false) {
        const p = document.createElement('p');
        p.dataset.previoReuma = '';
        p.className = 'nx-campo__ayuda';
        if (alerta) p.setAttribute('role', 'status');
        else p.dataset.previo = '';
        p.textContent = texto;
        destino.after(p);
        return p;
    }

    function fechaRegistro(valor) {
        const iso = perfil.lab.fecha(valor);
        return iso ? iso.split('-').reverse().join('/') : 'Fecha sin verificar';
    }

    function resumen(dato, estable = false, origen = '') {
        const fecha = fechaRegistro(dato.fecha);
        if (dato.empate) return 'Resultados discordantes · ' + fecha + '. Revisa las visitas.';
        const cualitativo = /^(positivo|negativo)$/i.test(dato.valor);
        const valor = cualitativo ? dato.valor.toLowerCase() : dato.valor;
        if (estable) {
            const texto = cualitativo ? valor[0].toUpperCase() + valor.slice(1) : valor;
            return [origen, texto, fecha, dato.tipo, dato.profesional].filter(Boolean).join(' · ');
        }
        const etiqueta = origen || (dato.fecha ? 'Último resultado' : 'Registro previo');
        return etiqueta + (cualitativo ? ' ' : ' · ') + valor + ' · ' + fecha;
    }

    function avisarDiscordancia() {
        const hla = referencia?.hla;
        if (!hla) return;
        const actual = document.querySelector('.hla-btn.active')?.dataset.value;
        const cambia = ['positivo', 'negativo'].includes(actual) && actual !== hla.valor.toLowerCase();
        const aviso = referencia.aviso;
        aviso.hidden = !cambia && (!hla.discordante || hla.empate);
        aviso.textContent = cambia
            ? 'El resultado difiere del previo. Al registrarlo se conserva la visita anterior.'
            : hla.discordante && !hla.empate
                ? 'Resultado discordante previo · ' + hla.discordante.valor + ' · ' + fechaRegistro(hla.discordante.fecha)
                : '';
    }

    function mostrarReferencias(datos) {
        const cip = String(datos.idPaciente || '').trim();
        const dx = primario.value;
        const delDiagnostico = f => f && cip && dx &&
            String(f.ID_Paciente ?? f.idPaciente ?? '').trim() === cip &&
            f.diagnosticoPrimario === dx && (!f.pathology || f.pathology === dx);
        const filas = (datos.historialVisitas || []).filter(delDiagnostico);
        const ultimaVisita = datos.ultimaVisita;
        const ultima = delDiagnostico(ultimaVisita) ? [ultimaVisita] : [];
        const leer = (actos, campo) => HubTools.normalizer.ultimoBiomarcador(actos, campo);
        const origen = (dato, datoUltima) => {
            const dia = perfil.lab.fecha(dato.fecha);
            const diaUltima = perfil.lab.fecha(ultimaVisita?.Fecha_Visita ?? ultimaVisita?.fechaVisita);
            if (dia && diaUltima && dia < diaUltima) return 'Resultado anterior';
            if (dia && dia === diaUltima && datoUltima?.valor?.toLowerCase() === dato.valor.toLowerCase()) {
                return 'Resultado de la última visita';
            }
            return dia && dia === diaUltima ? 'Resultado de otro acto registrado' : 'Resultado registrado';
        };
        referencia = { cip, dx, carga: carga() };
        for (const id of ['hlaB27', 'fr', 'apcc', 'ana']) {
            const tarjeta = porId(id + 'Container');
            if (tarjeta.style.display === 'none') continue;
            // En los libros previos, el detalle de ANA nunca acredita por sí solo un positivo.
            const leerResultado = actos => leer(actos, id) || (id === 'fr' && dx === 'sjogren' && leer(actos, 'FR_Sjogren'));
            const dato = leerResultado(filas);
            const texto = dato ? resumen(dato, id === 'hlaB27', origen(dato, leerResultado(ultima))) : datos.biomarcadoresRegistrados?.[id];
            if (texto) nota(tarjeta.querySelector('.biomarker-name'), texto);
            if (!dato) continue;
            if (id === 'ana') {
                referencia.ana = !!referencia.carga && !!perfil.lab.fecha(dato.fecha) && !dato.empate && /^(positivo|negativo)$/i.test(dato.valor);
            }
            if (id === 'hlaB27') {
                referencia.hla = dato;
                if (!dato.empate && !dato.discordante && /^(positivo|negativo)$/i.test(dato.valor)) {
                    referencia.estable = dato.valor.toLowerCase();
                    tarjeta.querySelectorAll('.hla-btn').forEach(b =>
                        b.classList.toggle('active', b.dataset.value === referencia.estable));
                }
                referencia.aviso = nota(tarjeta.querySelector('.biomarker-badges'), '', true);
                actualizarBiomarcadores();
            }
        }
        for (const [id, campo] of Object.entries(inmunologia[dx] || {})) {
            const dato = leer(filas, campo);
            if (dato) nota(porId(id), resumen(dato, false, origen(dato, leer(ultima, campo))));
        }
    }

    function referenciaEstable(fila, anteriores) {
        const tarjeta = porId('hlaB27Container');
        if (tarjeta.style.display === 'none' || HubTools.normalizer.ultimoBiomarcador([fila], 'hlaB27')) return;
        const dato = HubTools.normalizer.ultimoBiomarcador(anteriores, 'hlaB27');
        if (dato) nota(tarjeta.querySelector('.biomarker-name'), 'Antecedente · ' + resumen(dato, true));
    }

    function historial(datos) {
        olvidarReferencias();
        reiniciarBiomarcadores();
        // «Confirmado en esta visita» acredita solo el acto anterior.
        const previa = datos.situacionPrevia;
        situacion.value = perfil.situaciones.includes(previa) && previa !== 'Confirmado en esta visita' ? previa : '';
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
        mostrarReferencias(datos);
    }

    function resultado(id) {
        const tarjeta = porId(id + 'Container');
        if (tarjeta.style.display === 'none') return 'ND';
        const v = tarjeta.querySelector('.biomarker-badge.active')?.dataset.value;
        if (id === 'hlaB27' && referencia?.estable && referencia.estable === v) return 'ND';
        return normalizarEstado(v);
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
        porId('idPaciente').addEventListener('change', () => {
            if (referencia && referencia.cip !== porId('idPaciente').value.trim()) olvidarReferencias();
        });
        window.addEventListener('databaseLoaded', () => {
            if (referencia && referencia.carga !== carga()) olvidarReferencias();
        });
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
    HubTools.cabeceraReuma = Object.freeze({ iniciar, adaptar, historial, referenciaEstable, anaPrevio, recoger, validar, actualizarBiomarcadores });
})();
