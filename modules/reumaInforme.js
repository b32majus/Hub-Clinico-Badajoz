/* REU-22 · Presentación del informe de servicio de Reumatología.
 * Solo pinta el modelo agregado que recibe: no calcula indicadores clínicos,
 * no lee almacenamiento ni red y nunca usa innerHTML con datos.
 * Publica globalThis.ReumaInforme y module.exports. */
(function (root) {
    'use strict';

    const TITULO = 'Informe de servicio · Reumatología';

    function crear(doc, etiqueta, atributos, texto) {
        const nodo = doc.createElement(etiqueta);
        if (atributos) {
            for (const clave of Object.keys(atributos)) {
                const valor = atributos[clave];
                if (valor !== null && valor !== undefined) nodo.setAttribute(clave, String(valor));
            }
        }
        if (texto !== null && texto !== undefined) nodo.textContent = String(texto);
        return nodo;
    }

    function anexar(padre, hijos) {
        for (const hijo of hijos) {
            if (hijo !== null && hijo !== undefined) padre.appendChild(hijo);
        }
        return padre;
    }

    function textoValor(valor) {
        if (valor === null || valor === undefined || valor === '') return 'Sin datos';
        if (typeof valor === 'number') {
            if (!Number.isFinite(valor)) return 'Sin datos';
            return String(Math.round(valor * 100) / 100).replace('.', ',');
        }
        return String(valor);
    }

    function textoMedia(valor) {
        if (valor === null || valor === undefined || valor === '') return 'Sin mediciones';
        return textoValor(valor);
    }

    function textoPorcentaje(valor) {
        if (valor === null || valor === undefined || valor === '') return 'Sin datos';
        if (typeof valor === 'number') {
            if (!Number.isFinite(valor)) return 'Sin datos';
            return String(valor).replace('.', ',') + '\u00a0%';
        }
        const s = String(valor);
        return s.includes('%') ? s : s + ' %';
    }

    function fechaVisible(valor) {
        const s = valor === null || valor === undefined ? '' : String(valor).trim();
        if (!s) return 'Sin datos';
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
        return m ? m[3] + '/' + m[2] + '/' + m[1] : s;
    }

    function periodoTexto(periodo) {
        const p = periodo || {};
        const desde = p.desde === null || p.desde === undefined ? '' : String(p.desde).trim();
        const hasta = p.hasta === null || p.hasta === undefined ? '' : String(p.hasta).trim();
        if (!desde && !hasta) return 'Sin filtro de fechas';
        if (desde && hasta) return fechaVisible(desde) + ' – ' + fechaVisible(hasta);
        return (desde ? 'desde ' : 'hasta ') + fechaVisible(desde || hasta);
    }

    function esNodo(valor) {
        return !!valor && typeof valor === 'object' && typeof valor.appendChild === 'function';
    }

    function paresDatos(doc, pares, clase) {
        const dl = crear(doc, 'dl', { class: clase || 'nx-datos' });
        for (const par of pares) {
            dl.appendChild(crear(doc, 'dt', null, par.etiqueta));
            const dd = crear(doc, 'dd');
            if (esNodo(par.valor)) dd.appendChild(par.valor);
            else dd.textContent = par.valor === null || par.valor === undefined ? 'Sin datos' : String(par.valor);
            dl.appendChild(dd);
        }
        return dl;
    }

    function tabla(doc, opciones) {
        const numeros = new Set(opciones.numericas || []);
        const marco = crear(doc, 'div', {
            class: 'nx-tabla-marco nx-informe__marco',
            role: 'region',
            'aria-label': opciones.titulo,
            tabindex: '0'
        });
        const t = crear(doc, 'table', { class: 'nx-tabla nx-tabla--compacta' });
        t.appendChild(crear(doc, 'caption', null, opciones.titulo));
        const thead = crear(doc, 'thead');
        const filaCabecera = crear(doc, 'tr');
        opciones.cabeceras.forEach((cabecera, indice) => {
            const atributos = { scope: 'col' };
            if (numeros.has(indice)) atributos.class = 'nx-tabla__num';
            filaCabecera.appendChild(crear(doc, 'th', atributos, cabecera));
        });
        thead.appendChild(filaCabecera);
        t.appendChild(thead);
        const tbody = crear(doc, 'tbody');
        for (const [indiceFila, fila] of opciones.filas.entries()) {
            const tr = crear(doc, 'tr');
            fila.forEach((valor, indice) => {
                if (indice === 0) {
                    tr.appendChild(crear(doc, 'th', { scope: 'row' }, valor));
                } else {
                    const atributos = {};
                    if (numeros.has(indice)) atributos.class = 'nx-tabla__num';
                    const celda = crear(doc, 'td', atributos, valor);
                    if (opciones.cobertura && indice === fila.length - 1) {
                        const porcentaje = opciones.cobertura[indiceFila];
                        if (typeof porcentaje === 'number' && Number.isFinite(porcentaje) && porcentaje >= 0 && porcentaje <= 100) {
                            celda.appendChild(crear(doc, 'progress', {
                                class: 'nx-informe__progreso', value: porcentaje, max: 100,
                                'aria-label': 'Cobertura ' + fila[0]
                            }));
                        }
                    }
                    tr.appendChild(celda);
                }
            });
            tbody.appendChild(tr);
        }
        t.appendChild(tbody);
        marco.appendChild(t);
        return marco;
    }

    function vacio(doc, texto) {
        const bloque = crear(doc, 'div', { class: 'nx-vacio' });
        anexar(bloque, [
            crear(doc, 'p', { class: 'nx-vacio__titulo' }, 'Sin datos'),
            crear(doc, 'p', { class: 'nx-vacio__texto' }, texto)
        ]);
        return bloque;
    }

    function seccion(doc, titulo) {
        const sec = crear(doc, 'section', { class: 'nx-tarjeta nx-informe__seccion' });
        const cabecera = crear(doc, 'header', { class: 'nx-tarjeta__cabecera' });
        cabecera.appendChild(crear(doc, 'h2', { class: 'nx-tarjeta__titulo' }, titulo));
        sec.appendChild(cabecera);
        const cuerpo = crear(doc, 'div', { class: 'nx-tarjeta__cuerpo nx-informe__cuerpo' });
        sec.appendChild(cuerpo);
        return { seccion: sec, cuerpo: cuerpo };
    }

    function textoDisponibilidad(modelo) {
        const valor = modelo.disponibilidad;
        if (valor === 'ok') return 'Disponibilidad: datos disponibles';
        if (valor === 'unavailable') return 'Disponibilidad: no disponible';
        if (valor === 'error') return 'Disponibilidad: error al obtener los datos';
        if (valor === null || valor === undefined || valor === '') return 'Disponibilidad: sin datos';
        return 'Disponibilidad: ' + String(valor);
    }

    function claseDisponibilidad(modelo) {
        const valor = modelo.disponibilidad;
        if (valor === 'ok') return 'nx-informe__disponibilidad--ok';
        if (valor === 'unavailable') return 'nx-informe__disponibilidad--aviso';
        if (valor === 'error') return 'nx-informe__disponibilidad--error';
        return '';
    }

    function pintarCabecera(doc, modelo) {
        const cabecera = crear(doc, 'header', { class: 'nx-cabecera nx-informe__cabecera' });
        const bloque = crear(doc, 'div');
        anexar(bloque, [
            crear(doc, 'p', { class: 'nx-cabecera__ruta' }, 'ReumaNEXus · Estadísticas'),
            crear(doc, 'h1', { class: 'nx-cabecera__titulo' }, TITULO)
        ]);
        cabecera.appendChild(bloque);

        const filtros = Array.isArray(modelo.filtros) ? modelo.filtros : [];
        let valorFiltros;
        if (!filtros.length) {
            valorFiltros = 'Sin filtros';
        } else {
            const lista = crear(doc, 'ul', { class: 'nx-informe__filtros' });
            for (const filtro of filtros) {
                const f = filtro || {};
                const etiqueta = f.etiqueta === null || f.etiqueta === undefined ? '' : String(f.etiqueta).trim();
                const valor = textoValor(f.valor);
                lista.appendChild(crear(doc, 'li', null, etiqueta ? etiqueta + ': ' + valor : valor));
            }
            valorFiltros = lista;
        }

        const factores = paresDatos(doc, [
            { etiqueta: 'Fecha de generación', valor: fechaVisible(modelo.generado) },
            { etiqueta: 'Patología', valor: textoValor(modelo.patologia) },
            { etiqueta: 'Periodo', valor: periodoTexto(modelo.periodo) },
            { etiqueta: 'Filtros', valor: valorFiltros },
            { etiqueta: 'Criterio de cohorte', valor: textoValor(modelo.criterio) },
            { etiqueta: 'Pacientes', valor: textoValor(modelo.pacientes) }
        ], 'nx-datos nx-informe__cabecera-datos');
        cabecera.appendChild(factores);

        const disponibilidad = crear(doc, 'p', {
            class: ('nx-informe__disponibilidad ' + claseDisponibilidad(modelo)).trim(),
            'data-disponibilidad': modelo.disponibilidad === null || modelo.disponibilidad === undefined ? '' : modelo.disponibilidad,
            role: 'status'
        }, textoDisponibilidad(modelo));
        cabecera.appendChild(disponibilidad);
        return cabecera;
    }

    function pintarResumen(doc, modelo) {
        const { seccion: sec, cuerpo } = seccion(doc, 'Resumen');
        const resumen = Array.isArray(modelo.resumen) ? modelo.resumen : [];
        if (!resumen.length) {
            cuerpo.appendChild(vacio(doc, 'Sin datos de resumen para los filtros aplicados.'));
            return sec;
        }
        const rejilla = crear(doc, 'div', { class: 'nx-cifras' });
        for (const item of resumen) {
            const kpi = item || {};
            const cifra = crear(doc, 'div', { class: 'nx-cifra' });
            anexar(cifra, [
                crear(doc, 'p', { class: 'nx-cifra__etiqueta' }, textoValor(kpi.etiqueta)),
                crear(doc, 'p', { class: 'nx-cifra__valor' }, textoValor(kpi.valor)),
                crear(doc, 'p', { class: 'nx-cifra__detalle' }, textoValor(kpi.detalle))
            ]);
            rejilla.appendChild(cifra);
        }
        cuerpo.appendChild(rejilla);
        return sec;
    }

    function pintarIndicadores(doc, modelo) {
        const { seccion: sec, cuerpo } = seccion(doc, 'Indicadores por patología');
        const grupos = Array.isArray(modelo.indicadores) ? modelo.indicadores : [];
        if (!grupos.length) {
            cuerpo.appendChild(vacio(doc, 'Sin pacientes para los filtros aplicados.'));
            return sec;
        }
        for (const grupo of grupos) {
            const bloque = crear(doc, 'div', { class: 'nx-informe__grupo' });
            bloque.appendChild(crear(doc, 'h3', { class: 'nx-informe__subtitulo' },
                grupo.patologia + ' · ' + textoValor(grupo.pacientes) + ' pacientes (última visita)'));
            const rejilla = crear(doc, 'div', { class: 'nx-cifras nx-informe__indicadores' });
            for (const t of grupo.tarjetas) {
                const tarjeta = crear(doc, 'div', { class: 'nx-cifra' });
                anexar(tarjeta, [
                    crear(doc, 'p', { class: 'nx-cifra__etiqueta' }, textoValor(t.titulo)),
                    crear(doc, 'p', { class: 'nx-cifra__valor' }, textoValor(t.valor)),
                    crear(doc, 'p', { class: 'nx-informe__meta' }, textoValor(t.detalle)),
                    t.criterio ? crear(doc, 'p', { class: 'nx-informe__nota' }, t.criterio) : null
                ]);
                rejilla.appendChild(tarjeta);
            }
            bloque.appendChild(rejilla);
            cuerpo.appendChild(bloque);
        }
        return sec;
    }

    function pintarEvolucion(doc, modelo) {
        const { seccion: sec, cuerpo } = seccion(doc, 'Evolución');
        cuerpo.appendChild(crear(doc, 'p', { class: 'nx-informe__texto' },
            'La serie tiene composición variable: cada intervalo resume a las personas con medición válida en ese intervalo, que pueden ser distintas de un intervalo a otro. La comparación primera–última usa las mismas personas en ambos extremos.'));
        const evolucion = Array.isArray(modelo.evolucion) ? modelo.evolucion : [];
        if (!evolucion.length) {
            cuerpo.appendChild(vacio(doc, 'Sin datos de evolución para los filtros aplicados.'));
            return sec;
        }
        for (const item of evolucion) {
            const datos = item || {};
            const instrumento = datos.instrumento || {};
            const patologia = textoValor(datos.patologia);
            const nombre = instrumento.nombre || instrumento.id || 'Sin datos';
            const booleano = instrumento.tipo === 'booleano';
            const escala = v => booleano && typeof v === 'number' ? v * 100 : v;
            const unidad = booleano ? ' (% que cumple)' : instrumento.unidad ? ' (' + instrumento.unidad + ')' : '';
            const bloque = crear(doc, 'div', { class: 'nx-informe__bloque' });
            bloque.appendChild(crear(doc, 'h3', { class: 'nx-informe__subtitulo' }, patologia + ' · ' + nombre + unidad));
            bloque.appendChild(crear(doc, 'p', { class: 'nx-informe__meta' },
                'Periodo de mediciones: ' + periodoTexto(datos.periodo) +
                ' · Intervalo: ' + textoValor(datos.intervalo) +
                ' · Pacientes: ' + textoValor(datos.pacientes) +
                ' · Con medición: ' + textoValor(datos.conMedicion) +
                ' · Mediciones: ' + textoValor(datos.mediciones)));

            const puntos = Array.isArray(datos.puntos) ? datos.puntos : [];
            if (!puntos.length) {
                bloque.appendChild(vacio(doc, 'Sin puntos en la serie de ' + patologia + ' · ' + nombre + '.'));
            } else {
                const filas = puntos.map(punto => {
                    const p = punto || {};
                    return [
                        textoValor(p.etiqueta),
                        textoValor(p.n),
                        textoMedia(escala(p.media))
                    ];
                });
                bloque.appendChild(tabla(doc, {
                    titulo: patologia + ' · ' + nombre + unidad + ' · Serie por intervalo',
                    cabeceras: ['Intervalo', 'N pacientes', 'Media'],
                    filas: filas,
                    numericas: [1, 2]
                }));
            }

            const pareada = datos.pareada || {};
            bloque.appendChild(crear(doc, 'h4', { class: 'nx-informe__subtitulo' }, 'Comparación primera–última'));
            bloque.appendChild(paresDatos(doc, [
                { etiqueta: 'Pacientes elegibles', valor: textoValor(pareada.elegibles) },
                { etiqueta: 'N comparable', valor: textoValor(pareada.n) },
                { etiqueta: 'Media inicial', valor: textoValor(escala(pareada.mediaInicial)) },
                { etiqueta: 'Media final', valor: textoValor(escala(pareada.mediaFinal)) }
            ], 'nx-datos nx-informe__pareada'));
            // Valores pareados ya calculados; nunca convertir ausencias en cero.
            const inicial = escala(pareada.mediaInicial), final = escala(pareada.mediaFinal);
            if (Number.isFinite(inicial) && Number.isFinite(final) && inicial >= 0 && final >= 0 && pareada.n > 0) {
                const maximo = Math.max(inicial, final);
                if (maximo > 0) {
                    const comparacion = crear(doc, 'div', { class: 'nx-informe__comparacion' });
                    for (const [etiqueta, valor] of [['Media inicial', inicial], ['Media final', final]]) {
                        const linea = crear(doc, 'div', { class: 'nx-informe__linea' });
                        anexar(linea, [
                            crear(doc, 'span', null, etiqueta),
                            crear(doc, 'progress', { class: 'nx-informe__progreso', max: maximo, value: valor, 'aria-label': etiqueta + ': ' + textoValor(valor) }),
                            crear(doc, 'strong', null, textoValor(valor))
                        ]);
                        comparacion.appendChild(linea);
                    }
                    bloque.appendChild(comparacion);
                }
            }
            cuerpo.appendChild(bloque);
        }
        return sec;
    }

    function pintarTratamientos(doc, modelo) {
        const { seccion: sec, cuerpo } = seccion(doc, 'Tratamientos');
        const tratamientos = modelo.tratamientos || {};
        const etiquetas = Array.isArray(tratamientos.etiquetas) ? tratamientos.etiquetas : [];
        const valores = Array.isArray(tratamientos.valores) ? tratamientos.valores : [];
        if (!etiquetas.length && !valores.length) {
            cuerpo.appendChild(vacio(doc, 'Sin datos de tratamientos para los filtros aplicados.'));
            return sec;
        }
        const unidad = tratamientos.unidad === null || tratamientos.unidad === undefined || tratamientos.unidad === ''
            ? 'Pacientes'
            : (String(tratamientos.unidad).trim().charAt(0).toUpperCase() + String(tratamientos.unidad).trim().slice(1));
        const total = Math.max(etiquetas.length, valores.length);
        const filas = [];
        for (let i = 0; i < total; i += 1) {
            filas.push([
                textoValor(etiquetas[i]),
                textoValor(valores[i])
            ]);
        }
        cuerpo.appendChild(tabla(doc, {
            titulo: 'Tratamientos · ' + unidad,
            cabeceras: ['Tratamiento', unidad],
            filas: filas,
            numericas: [1]
        }));
        return sec;
    }

    function pintarMedicacion(doc, modelo) {
        const { seccion: sec, cuerpo } = seccion(doc, 'Medicación vigente');
        const datos = modelo.medicacion || {};
        cuerpo.appendChild(crear(doc, 'p', { class: 'nx-informe__meta' }, textoValor(datos.coberturaTexto)));
        const motivos = Array.isArray(datos.motivosDetalle) ? datos.motivosDetalle : [];
        if (motivos.length) {
            cuerpo.appendChild(crear(doc, 'p', { class: 'nx-informe__nota' }, motivos.join(' · ')));
        }

        cuerpo.appendChild(crear(doc, 'h3', { class: 'nx-informe__subtitulo' }, 'Fármacos innovadores vigentes'));
        const innovadores = datos.innovadores || {};
        const etiquetas = Array.isArray(innovadores.etiquetas) ? innovadores.etiquetas : [];
        const valores = Array.isArray(innovadores.valores) ? innovadores.valores : [];
        if (innovadores.mensaje) {
            cuerpo.appendChild(vacio(doc, innovadores.mensaje));
        } else if (!etiquetas.length) {
            cuerpo.appendChild(vacio(doc, 'Sin fármacos innovadores vigentes registrados.'));
        } else {
            const maximo = Number.isFinite(innovadores.max) && innovadores.max > 0
                ? innovadores.max
                : Math.max(...valores.filter(v => Number.isFinite(v)), 1);
            const comparacion = crear(doc, 'div', { class: 'nx-informe__comparacion' });
            etiquetas.forEach((etiqueta, indice) => {
                const valor = Number.isFinite(valores[indice]) ? valores[indice] : 0;
                const linea = crear(doc, 'div', { class: 'nx-informe__linea' });
                anexar(linea, [
                    crear(doc, 'span', null, textoValor(etiqueta)),
                    crear(doc, 'progress', {
                        class: 'nx-informe__progreso', max: maximo, value: valor,
                        'aria-label': textoValor(etiqueta) + ': ' + valor + ' fichas'
                    }),
                    crear(doc, 'strong', null, textoValor(valor))
                ]);
                comparacion.appendChild(linea);
            });
            cuerpo.appendChild(comparacion);
            cuerpo.appendChild(crear(doc, 'p', { class: 'nx-informe__nota' },
                'Hasta 10 principios activos o fármacos más frecuentes de la familia registrada de biológicos y terapias dirigidas · una ficha por fármaco.'));
        }

        cuerpo.appendChild(crear(doc, 'h3', { class: 'nx-informe__subtitulo' }, 'Distribución por familia terapéutica'));
        const familias = datos.familias || {};
        const filasFamilias = Array.isArray(familias.filas) ? familias.filas : [];
        if (familias.mensaje) {
            cuerpo.appendChild(vacio(doc, familias.mensaje));
        } else {
            const filas = filasFamilias.map(fila => {
                const f = fila || {};
                const porcentaje = typeof f.porcentaje === 'number' && Number.isFinite(f.porcentaje)
                    ? textoPorcentaje(f.porcentaje.toFixed(1).replace('.', ','))
                    : 'Sin datos';
                return [textoValor(f.etiqueta), textoValor(f.valor), porcentaje];
            });
            cuerpo.appendChild(tabla(doc, {
                titulo: 'Distribución por familia terapéutica · ' + textoValor(familias.totalPares) + ' fármacos-ficha',
                cabeceras: ['Familia', 'Fármacos', '%'],
                filas: filas,
                numericas: [1, 2]
            }));
            cuerpo.appendChild(crear(doc, 'p', { class: 'nx-informe__nota' },
                'Fármacos vigentes por ficha · sin duplicar el mismo fármaco. Una ficha puede aportar más de un fármaco. No representa porcentajes de pacientes.'));
            if (familiesLocales(familias) > 0) {
                const locales = familiesLocales(familias);
                cuerpo.appendChild(crear(doc, 'p', { class: 'nx-informe__nota' },
                    'Además, ' + locales + (locales === 1 ? ' fármaco local queda' : ' fármacos locales quedan')
                    + ' fuera de esta composición (familia Locales Sjögren).'));
            }
        }
        return sec;
    }

    function familiesLocales(familias) {
        return Number.isFinite(familias?.localesFuera) ? familias.localesFuera : 0;
    }

    function pintarSeguimiento(doc, modelo) {
        const { seccion: sec, cuerpo } = seccion(doc, 'Seguimiento');
        cuerpo.appendChild(crear(doc, 'p', { class: 'nx-informe__texto' },
            'La referencia de seguimiento es hoy. «No evaluable» es un subconjunto parcial de sin medición e historial insuficiente; no se suma aparte. Los cuatro estados (actualizado, vencido, sin medición e historial insuficiente) suman las personas elegibles.'));
        const seguimiento = Array.isArray(modelo.seguimiento) ? modelo.seguimiento : [];
        if (!seguimiento.length) {
            cuerpo.appendChild(vacio(doc, 'Sin datos de seguimiento para los filtros aplicados.'));
            return sec;
        }
        for (const item of seguimiento) {
            const datos = item || {};
            const patologia = datos.patologiaTexto || datos.patologia || 'Sin datos';
            const bloque = crear(doc, 'div', { class: 'nx-informe__bloque' });
            bloque.appendChild(crear(doc, 'h3', { class: 'nx-informe__subtitulo' }, patologia + ' · Seguimiento por instrumento'));
            bloque.appendChild(crear(doc, 'p', { class: 'nx-informe__meta' },
                'Fecha de referencia: ' + fechaVisible(datos.fechaReferencia) +
                ' · Pacientes elegibles: ' + textoValor(datos.elegibles)));
            const instrumentos = Array.isArray(datos.instrumentos) ? datos.instrumentos : [];
            if (!instrumentos.length) {
                bloque.appendChild(vacio(doc, 'Sin instrumentos de seguimiento para ' + patologia + '.'));
            } else {
                const filas = instrumentos.map(instrumento => {
                    const ins = instrumento || {};
                    return [
                        textoValor(ins.nombre || ins.id),
                        textoValor(ins.actualizado),
                        textoValor(ins.vencido),
                        textoValor(ins.sinMedicion),
                        textoValor(ins.historialInsuficiente),
                        textoValor(ins.noEvaluable),
                        textoValor(datos.elegibles),
                        textoPorcentaje(ins.cobertura)
                    ];
                });
                bloque.appendChild(tabla(doc, {
                    titulo: patologia + ' · Seguimiento por instrumento',
                    cabeceras: ['Instrumento', 'Actualizado', 'Vencido', 'Sin medición', 'Historial insuficiente', 'No evaluable', 'N', '%'],
                    filas: filas,
                    numericas: [1, 2, 3, 4, 5, 6, 7],
                    cobertura: instrumentos.map(ins => ins && ins.cobertura)
                }));
            }
            cuerpo.appendChild(bloque);
        }
        return sec;
    }

    function pintarLimites(doc) {
        const { seccion: sec, cuerpo } = seccion(doc, 'Límites');
        const lista = crear(doc, 'ul', { class: 'nx-informe__limites' });
        for (const texto of [
            'Datos sintéticos de demostración.',
            'La referencia de seguimiento es hoy.',
            'Informe agregado: no incluye identificadores de paciente, nombres ni tablas individuales.'
        ]) {
            lista.appendChild(crear(doc, 'li', null, texto));
        }
        cuerpo.appendChild(lista);
        return sec;
    }

    function pintar(contenedor, modelo) {
        if (!contenedor || typeof contenedor.appendChild !== 'function') {
            throw new TypeError('ReumaInforme.pintar necesita un contenedor');
        }
        const doc = contenedor.ownerDocument || (root && root.document);
        if (!doc || typeof doc.createElement !== 'function') {
            throw new TypeError('ReumaInforme.pintar necesita un documento');
        }
        const datos = modelo || {};
        while (contenedor.firstChild) contenedor.removeChild(contenedor.firstChild);
        const informe = crear(doc, 'div', { class: 'nx-informe', 'data-nx-informe': 'reuma' });
        anexar(informe, [
            pintarCabecera(doc, datos),
            pintarResumen(doc, datos),
            pintarIndicadores(doc, datos),
            pintarEvolucion(doc, datos),
            datos.medicacion ? pintarMedicacion(doc, datos) : pintarTratamientos(doc, datos),
            pintarSeguimiento(doc, datos),
            pintarLimites(doc)
        ]);
        contenedor.appendChild(informe);
        return informe;
    }

    const api = Object.freeze({
        pintar: pintar
    });

    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (root) root.ReumaInforme = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
