(function (root) {
    'use strict';

    var MDHAQ_LETRAS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
    var MDHAQ_ITEMS = [
        { item: 'a', texto: 'a. ¿Vestirse solo/a, incluyendo abrocharse botones y atarse los zapatos' },
        { item: 'b', texto: 'b. ¿Acostarse y levantarse de la cama' },
        { item: 'c', texto: 'c. ¿Levantar un vaso o taza llena hasta la boca' },
        { item: 'd', texto: 'd. ¿Caminar en terreno llano en exteriores' },
        { item: 'e', texto: 'e. ¿Lavarse y secarse todo el cuerpo' },
        { item: 'f', texto: 'f. ¿Agacharse a recoger ropa del suelo' },
        { item: 'g', texto: 'g. ¿Abrir y cerrar grifos' },
        { item: 'h', texto: 'h. ¿Entrar y salir de un coche, autobús, tren o avión' },
        { item: 'i', texto: 'i. ¿Caminar 3 km si lo desea' },
        { item: 'j', texto: 'j. ¿Participar en deportes y juegos como desee' }
    ];
    var MDHAQ_LEYENDA = '0 = Sin dificultad | 1 = Con alguna dificultad | 2 = Con mucha dificultad | 3 = Incapaz';

    function areaDeServicio(servicio) {
        var value = servicio == null ? '' : String(servicio).trim();
        if (!value) return 'sin_servicio';
        if (value === 'Dermatología') return 'dermatologia';
        if (value === 'Reumatología') return 'reumatologia';
        return 'sin_definir';
    }

    function pintarMdhaq(contenedor, prefijo) {
        if (!contenedor || contenedor.children.length > 0) return;
        var wrapper = document.createElement('div');
        wrapper.className = 'nx-formulario';
        MDHAQ_ITEMS.forEach(function (item) {
            var letra = item.item.toUpperCase();
            var campo = document.createElement('div');
            campo.className = 'nx-campo';
            var label = document.createElement('label');
            label.className = 'nx-campo__etiqueta';
            label.setAttribute('for', prefijo + 'Mdhaq' + letra);
            label.textContent = item.texto;
            var select = document.createElement('select');
            select.className = 'nx-campo__control';
            select.id = prefijo + 'Mdhaq' + letra;
            var vacio = document.createElement('option');
            vacio.value = '';
            vacio.textContent = '—';
            select.appendChild(vacio);
            ['0', '1', '2', '3'].forEach(function (valor) {
                var option = document.createElement('option');
                option.value = valor;
                option.textContent = valor;
                select.appendChild(option);
            });
            campo.appendChild(label);
            campo.appendChild(select);
            wrapper.appendChild(campo);
        });
        contenedor.appendChild(wrapper);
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
        if (answers.length !== 10 || evaDolor == null || evaGlobal == null) {
            return { completo: false, total: null, categoria: '' };
        }
        var hub = root.HubTools;
        var calcular = hub && hub.scores && typeof hub.scores.calcularRAPID3 === 'function' ? hub.scores.calcularRAPID3 : null;
        if (!calcular) return { completo: false, total: null, categoria: '' };
        var suma = answers.reduce(function (total, answer) { return total + Number(answer.score); }, 0);
        var result = calcular({ fnRaw: suma, evaDolor: Number(evaDolor), evaGlobal: Number(evaGlobal) });
        if (!result || result.total === '' || !isFinite(Number(result.total))) return { completo: false, total: null, categoria: '' };
        return { completo: true, total: Number(result.total), categoria: result.categoria };
    }

    var DLQI_QUESTIONS = [
        { id: 1, text: 'Durante los últimos 7 días, ¿ha tenido la piel irritada, con picor, dolor o escozor?' },
        { id: 2, text: 'Durante los últimos 7 días, ¿se ha sentido incómodo/a o avergonzado/a por tener problemas en la piel?' },
        { id: 3, text: 'Durante los últimos 7 días, ¿han interferido sus problemas de piel en las actividades de compras o de cuidado de su casa o jardín?', sinRelacion: true },
        { id: 4, text: 'Durante los últimos 7 días, ¿han influido sus problemas de piel en la elección de la ropa que lleva?', sinRelacion: true },
        { id: 5, text: 'Durante los últimos 7 días, ¿han afectado sus problemas de piel a sus actividades sociales o de ocio?', sinRelacion: true },
        { id: 6, text: 'Durante los últimos 7 días, ¿le ha sido difícil practicar algún deporte a causa de sus problemas de piel?', sinRelacion: true },
        { id: 7, text: 'Durante los últimos 7 días, ¿sus problemas de piel le han impedido totalmente trabajar o estudiar?', special: true },
        { id: 8, text: 'Durante los últimos 7 días, ¿han interferido sus problemas de piel en su relación con su pareja, amigos o familiares?', sinRelacion: true },
        { id: 9, text: 'Durante los últimos 7 días, ¿le ha resultado difícil ir a la cama o dormir a causa de sus problemas de piel?', sinRelacion: true },
        { id: 10, text: 'Durante los últimos 7 días, ¿el tratamiento para su problemas de piel le ha causado problemas en su casa o le ha resultado molesto?', sinRelacion: true }
    ];

    var DLQI_STANDARD_OPTIONS = [
        { label: 'Mucho', value: 3 },
        { label: 'Bastante', value: 2 },
        { label: 'Un poco', value: 1 },
        { label: 'Nada', value: 0 }
    ];

    var DLQI_OPTIONS_WITH_NR = [
        { label: 'Mucho', value: 3 },
        { label: 'Bastante', value: 2 },
        { label: 'Un poco', value: 1 },
        { label: 'Nada', value: 0 },
        { label: 'Sin relación', value: 0, idToken: 'NR' }
    ];

    var DLQI_Q7_FOLLOWUP = [
        { label: 'Bastante', value: 2 },
        { label: 'Un poco', value: 1 },
        { label: 'Nada', value: 0 },
        { label: 'Sin relación', value: 0, idToken: 'NR' }
    ];

    function getDLQIInterpretation(total) {
        if (total <= 1) return 'Sin efecto sobre la calidad de vida';
        if (total <= 5) return 'Efecto leve sobre la calidad de vida';
        if (total <= 10) return 'Efecto moderado sobre la calidad de vida';
        if (total <= 20) return 'Efecto muy importante sobre la calidad de vida';
        return 'Efecto extremadamente importante sobre la calidad de vida';
    }

    function getDLQIAnswer(q) {
        if (q.special) {
            var aRadio = document.querySelector('input[name="dlqi_q7_a"]:checked');
            if (aRadio) {
                if (aRadio.getAttribute('data-dlqi-val') !== null) {
                    return { score: aRadio.getAttribute('data-dlqi-val'), text: 'Sí' };
                }
                var bRadio = document.querySelector('input[name="dlqi_q7_b"]:checked');
                if (bRadio) {
                    var bLabel = (bRadio.parentElement.textContent || '').trim();
                    return { score: bRadio.getAttribute('data-dlqi-val'), text: 'No — ' + bLabel };
                }
            }
        } else {
            var radio = document.querySelector('input[name="dlqi_q' + q.id + '"]:checked');
            if (radio) {
                var label = (radio.parentElement.textContent || '').trim();
                return { score: radio.getAttribute('data-dlqi-val'), text: label };
            }
        }
        return null;
    }

    // Sin la pregunta 7 completa no se calcula un total. Cero es una respuesta.
    function resumirDLQI(leer) {
        var answers = [];
        var total = 0;
        DLQI_QUESTIONS.forEach(function (q) {
            var a = leer(q);
            if (!a || a.score == null || a.score === '') return;
            var score = Number(a.score);
            answers.push({ item: q.id, score: score, response: a.text });
            total += score;
        });
        var complete = answers.length === DLQI_QUESTIONS.length;
        return { instrument: 'DLQI', value: complete ? total : null, complete: complete,
            answeredCount: answers.length, answers: answers };
    }

    function leerDLQI() {
        return resumirDLQI(getDLQIAnswer);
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
            input.id = prefijo + 'DlqiQ' + qId + (suffix ? suffix.toUpperCase() : '') + 'V' + (value === null ? 'trigger' : String(value) + (idToken || ''));
            input.setAttribute('data-dlqi-q', String(qId));
            if (typeof value === 'number') input.setAttribute('data-dlqi-val', String(value));
            if (isQ7Trigger) input.setAttribute('data-dlqi-q7-trigger', '');
            input.addEventListener('change', handleDLQIChange);
            wrapper.appendChild(input);
            wrapper.appendChild(document.createTextNode(' ' + label));
            return wrapper;
        }

        return createDLQIOption;
    }

    root.FarmaciaPromsServicio = {
        dlqi: {
            leer: leerDLQI, resumir: resumirDLQI, opciones: opcionesDLQI,
            DLQI_QUESTIONS: DLQI_QUESTIONS,
            DLQI_STANDARD_OPTIONS: DLQI_STANDARD_OPTIONS,
            DLQI_OPTIONS_WITH_NR: DLQI_OPTIONS_WITH_NR,
            DLQI_Q7_FOLLOWUP: DLQI_Q7_FOLLOWUP,
            getDLQIAnswer: getDLQIAnswer,
            getDLQIInterpretation: getDLQIInterpretation
        },
        areaDeServicio: areaDeServicio,
        MDHAQ_ITEMS: MDHAQ_ITEMS,
        MDHAQ_LEYENDA: MDHAQ_LEYENDA,
        pintarMdhaq: pintarMdhaq,
        leerMdhaq: leerMdhaq,
        calcularRapid3: calcularRapid3
    };
})(window);
