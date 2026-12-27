(function (root) {
    'use strict';

    var common = globalThis.NexusCuestionarios;
    var D = common.dlqi;
    var MDHAQ_ITEMS = common.mdhaq.items;
    var MDHAQ_LEYENDA = common.mdhaq.leyenda;
    var pintarMdhaq = common.mdhaq.pintar;

    function areaDeServicio(servicio) {
        var value = servicio == null ? '' : String(servicio).trim();
        if (!value) return 'sin_servicio';
        if (value === 'Dermatología') return 'dermatologia';
        if (value === 'Reumatología') return 'reumatologia';
        return 'sin_definir';
    }

    function leerMdhaq(prefijo) {
        var respuestas = [];
        MDHAQ_ITEMS.forEach(function (item) {
            var select = document.getElementById(prefijo + 'Mdhaq' + item.item.toUpperCase());
            if (!select || select.value === '') return;
            var score = Number(select.value);
            if (!isFinite(score) || Math.floor(score) !== score) return;
            respuestas.push({ item: item.item, score: score });
        });
        return respuestas;
    }

    function calcularRapid3(respuestas, evaDolor, evaGlobal) {
        var answers = Array.isArray(respuestas) ? respuestas : [];
        var suma = common.mdhaq.fnRaw(answers);
        if (suma === '' || evaDolor == null || evaGlobal == null || evaDolor === '' || evaGlobal === '') {
            return { completo: false, total: null, categoria: '' };
        }
        var hub = root.HubTools;
        var calcular = hub && hub.scores && typeof hub.scores.calcularRAPID3 === 'function' ? hub.scores.calcularRAPID3 : null;
        if (!calcular) return { completo: false, total: null, categoria: '' };
        var result = calcular({ fnRaw: suma, evaDolor: Number(evaDolor), evaGlobal: Number(evaGlobal) });
        if (!result || result.total === '' || !isFinite(Number(result.total))) return { completo: false, total: null, categoria: '' };
        return { completo: true, total: Number(result.total), categoria: result.categoria };
    }


    var DLQI_QUESTIONS = D.DLQI_QUESTIONS.map(function (text, index) {
        return { id: index + 1, text: text, special: index === 6 };
    });

    function getDLQIAnswer(q) {
        function read(suffix) {
            var node = document.querySelector('input[name="dlqi_q' + q.id + suffix + '"]:checked');
            return node ? node.getAttribute('data-answer') : '';
        }
        var score, text;
        if (q.id === 7) {
            var main = read('_a'), detail = read('_b');
            score = D.dlqiScore7(main, detail);
            text = D.dlqiQ7Label(main, detail).replace('No; ', 'No — ');
        } else {
            var raw = read('');
            score = D.dlqiScoreValue(raw, q.id - 1);
            text = D.dlqiAnswerLabel(q.id - 1, raw);
        }
        return score == null ? null : { score: String(score), text: text };
    }

    function leerDLQI() {
        return D.resumir(getDLQIAnswer);
    }

    function opcionesDLQI(prefijo, alCambiar) {
        function handleDLQIChange(e) {
            if (e.target.name === 'dlqi_q7_a') {
                var card = e.target.closest('.dlqi-card');
                if (card) {
                    var followUp = card.querySelector('.dlqi-card__followup');
                    if (followUp) {
                        followUp.classList.toggle('hidden', !e.target.hasAttribute('data-dlqi-q7-trigger'));
                        if (followUp.classList.contains('hidden')) {
                            var radios = followUp.querySelectorAll('input[type="radio"]');
                            for (var i = 0; i < radios.length; i++) radios[i].checked = false;
                        }
                    }
                }
            }
            alCambiar();
        }

        function createDLQIOption(qId, suffix, label, value, isQ7Trigger, idToken) {
            var wrapper = document.createElement('label');
            wrapper.className = 'dlqi-option';
            var input = document.createElement('input');
            input.type = 'radio';
            input.name = 'dlqi_q' + qId + (suffix ? '_' + suffix : '');
            input.id = prefijo + 'DlqiR26Q' + qId + (suffix ? suffix.toUpperCase() : '') + 'V' + (value === null ? 'trigger' : String(value) + (idToken || ''));
            input.setAttribute('data-dlqi-q', String(qId));
            input.setAttribute('data-answer', suffix === 'a' ? label : idToken || String(value));
            if (typeof value === 'number') input.setAttribute('data-dlqi-val', String(value));
            if (isQ7Trigger) input.setAttribute('data-dlqi-q7-trigger', '');
            input.addEventListener('change', handleDLQIChange);
            wrapper.appendChild(input);
            wrapper.appendChild(document.createTextNode(' ' + label));
            return wrapper;
        }

        return createDLQIOption;
    }

    function pintarDLQI(prefijo, alCambiar) {
        var container = document.getElementById(prefijo + 'DlqiQuestions');
        if (!container) return;
        while (container.firstChild) container.removeChild(container.firstChild);
        var createDLQIOption = opcionesDLQI(prefijo, alCambiar);

        var periodHeader = document.createElement('div');
        periodHeader.className = 'dlqi-period';
        // El modo del conjunto de pacientes no acredita el cuestionario.
        periodHeader.textContent = root.FARMACIA_MODO?.pacientesDemo === false
            ? 'DLQI de prueba sin homologar. No utilizar con pacientes ni para decisiones clínicas.'
            : D.DLQI_WARNING;
        container.appendChild(periodHeader);

        DLQI_QUESTIONS.forEach(function (q) {
            var card = document.createElement('div');
            card.className = 'dlqi-card';
            var qText = document.createElement('div');
            qText.className = 'dlqi-card__question';
            qText.textContent = q.id + '. ' + q.text;
            card.appendChild(qText);
            var optionsRow = document.createElement('div');
            optionsRow.className = 'dlqi-card__options';
            if (q.special) {
                D.DLQI_Q7_MAIN_OPTIONS.forEach(function (main) {
                    var value = D.dlqiScore7(main, '');
                    optionsRow.appendChild(createDLQIOption(7, 'a', main, value, value === null, value === 0 ? 'NR' : ''));
                });
                card.appendChild(optionsRow);
                var followUp = document.createElement('div');
                followUp.className = 'dlqi-card__followup hidden';
                var fuLabel = document.createElement('span');
                fuLabel.className = 'dlqi-card__followup-label';
                fuLabel.textContent = D.Q7_DETAIL_TEXT;
                followUp.appendChild(fuLabel);
                var fuOptions = document.createElement('div');
                fuOptions.className = 'dlqi-card__options dlqi-card__options--followup';
                D.DLQI_Q7_DETAIL_OPTIONS.forEach(function (opt) {
                    fuOptions.appendChild(createDLQIOption(7, 'b', opt.text, Number(opt.value), false));
                });
                followUp.appendChild(fuOptions);
                card.appendChild(followUp);
            } else {
                var opts = D.dlqiOptionsFor(q.id - 1);
                opts.forEach(function (opt) {
                    optionsRow.appendChild(createDLQIOption(q.id, null, opt.text, D.dlqiScoreValue(opt.value, q.id - 1), false, opt.value === "NR" ? "NR" : ""));
                });
                card.appendChild(optionsRow);
            }
            container.appendChild(card);
        });
    }

    function actualizarDLQI(prefijo) {
        var result = leerDLQI();
        var total = document.getElementById(prefijo + 'DlqiTotal');
        var info = document.getElementById(prefijo + 'DlqiInterp');
        if (total) total.textContent = result.complete ? String(result.value) : '—';
        if (info) info.textContent = result.complete ? ' — Suma técnica de prueba R26' : ' — ' + D.dlqiResultText({
            state: result.answeredCount ? 'partial' : 'empty', answered: result.answeredCount
        });
        return result.value;
    }

    root.FarmaciaPromsServicio = {
        dlqi: {
            leer: leerDLQI, resumir: D.resumir, pintar: pintarDLQI, actualizar: actualizarDLQI,
            DLQI_QUESTIONS: DLQI_QUESTIONS, version: D.VERSION, getDLQIAnswer: getDLQIAnswer
        },
        areaDeServicio: areaDeServicio,
        MDHAQ_ITEMS: MDHAQ_ITEMS,
        MDHAQ_LEYENDA: MDHAQ_LEYENDA,
        pintarMdhaq: pintarMdhaq,
        leerMdhaq: leerMdhaq,
        calcularRapid3: calcularRapid3
    };
})(window);
