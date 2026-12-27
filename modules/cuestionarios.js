// Nexus · definiciones comunes. El módulo no lee pacientes, borradores ni libros.
// Candidato de demostración. Véase docs/manual-tecnico/12-cuestionarios.md.
(function (root) {
    'use strict';
    const VERSION = 'DLQI-D02-DEMO-1';
    const DLQI_WARNING = 'Versión de prueba R26. Texto y permisos pendientes de validación. Solo para datos sintéticos.';
    const Q7_DETAIL_TEXT = 'Durante los últimos 7 días, ¿le han molestado sus problemas de piel en su trabajo o en sus estudios?';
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

    const mdhaqIds = Object.freeze(MDHAQ_ITEMS.map(q => 'mdhaq' + q.item.toUpperCase()));
    function fnRaw(answers) {
        if (!Array.isArray(answers) || answers.length !== MDHAQ_ITEMS.length) return '';
        let sum = 0;
        for (const q of MDHAQ_ITEMS) {
            const answer = answers.find(a => a && a.item === q.item);
            if (!answer || !['number','string'].includes(typeof answer.score) ||
                !/^[0-3]$/.test(String(answer.score))) return '';
            sum += Number(answer.score);
        }
        return sum;
    }

    function pintarMdhaq(contenedor, prefijo) {
        if (!contenedor || contenedor.children.length > 0) return;
        var reuma = !prefijo;
        var legend = contenedor.previousElementSibling;
        if (legend && legend.hasAttribute('data-mdhaq-leyenda')) legend.textContent = MDHAQ_LEYENDA;
        var wrapper = reuma ? contenedor : document.createElement('div');
        if (!reuma) wrapper.className = 'nx-formulario';
        MDHAQ_ITEMS.forEach(function (item) {
            var letra = item.item.toUpperCase();
            var campo = document.createElement('div');
            campo.className = reuma ? 'mdhaq-item' : 'nx-campo';
            var label = document.createElement('label');
            if (!reuma) label.className = 'nx-campo__etiqueta';
            label.setAttribute('for', (reuma ? 'mdhaq' : prefijo + 'Mdhaq') + letra);
            label.textContent = item.texto;
            var select = document.createElement('select');
            select.className = reuma ? 'mdhaq-select nx-campo__control' : 'nx-campo__control';
            select.id = (reuma ? 'mdhaq' : prefijo + 'Mdhaq') + letra;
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
        if (!reuma) contenedor.appendChild(wrapper);
    }

    const DLQI_QUESTIONS = Object.freeze([
      'Durante los últimos 7 días, ¿ha sentido picor, dolor o escozor en la piel?',
      'Durante los últimos 7 días, ¿se ha sentido incómodo/a o cohibido/a debido a sus problemas de piel?',
      'Durante los últimos 7 días, ¿le han molestado sus problemas de piel para hacer la compra u ocuparse de la casa (o del jardín)?',
      'Durante los últimos 7 días, ¿han influido sus problemas de piel en la elección de la ropa que lleva?',
      'Durante los últimos 7 días, ¿han influido sus problemas de piel en cualquier actividad social o recreativa?',
      'Durante los últimos 7 días, ¿ha tenido dificultades para hacer deporte debido a sus problemas de piel?',
      'Durante los últimos 7 días, ¿sus problemas de piel le han impedido totalmente trabajar o estudiar?',
      'Durante los últimos 7 días, ¿han causado sus problemas de piel dificultades con su pareja o sus amigos y familiares?',
      'Durante los últimos 7 días, ¿han causado sus problemas de piel dificultades sexuales?',
      'Durante los últimos 7 días, ¿le ha causado problemas el tratamiento de la piel, por ejemplo ensuciándole la casa o quitándole tiempo?'
    ]);

    const DLQI_OPTIONS_FULL = Object.freeze([
      { value: '3', text: 'Mucho' },
      { value: '2', text: 'Bastante' },
      { value: '1', text: 'Un poco' },
      { value: '0', text: 'Nada' }
    ]);

    const DLQI_OPTIONS_NO_RELATION = Object.freeze([
      ...DLQI_OPTIONS_FULL,
      { value: 'NR', text: 'Sin relación' }
    ]);

    const DLQI_Q7_MAIN_OPTIONS = Object.freeze(['Sí', 'No', 'Sin relación']);

    const DLQI_Q7_DETAIL_OPTIONS = Object.freeze([
      { value: '2', text: 'Bastante' },
      { value: '1', text: 'Un poco' },
      { value: '0', text: 'Nada' }
    ]);

    function dlqiKey(index) {
      return 'dlqi_q' + (index + 1);
    }

    // Pregunta 1: opciones completas. Preguntas 3-6, 8-10: con «Sin relación».
    // Pregunta 7: principal Sí/No/Sin relación; solo No pide 2/1/0.
    function dlqiOptionsFor(index) {
      if (index === 0 || index === 1) return DLQI_OPTIONS_FULL;
      if (index === 6) return DLQI_Q7_MAIN_OPTIONS;
      return DLQI_OPTIONS_NO_RELATION;
    }

    function dlqiScoreValue(raw, index) {
      const options = dlqiOptionsFor(index);
      const option = options.find(o => typeof o === 'object' && (o.value === String(raw) || o.text === raw));
      return option ? (option.value === 'NR' ? 0 : Number(option.value)) : null;
    }

    function dlqiScore7(main, detail) {
      if (main === 'Sí') return 3;
      if (main === 'Sin relación') return 0;
      if (main !== 'No' || !DLQI_Q7_DETAIL_OPTIONS.some(o => o.value === String(detail))) return null;
      return Number(detail);
    }

    function dlqiQ7Composite(main, detail) {
      if (dlqiScore7(main, detail) === null) return '';
      return main === 'No' ? 'No|' + detail : main;
    }

    function dlqiQ7Label(main, detail) {
      if (!main) return '';
      if (main === 'No') {
        const d = DLQI_Q7_DETAIL_OPTIONS.find(o => o.value === detail);
        return detail ? 'No; ' + (d ? d.text : detail) : 'No (sin detalle)';
      }
      return main;
    }

    function dlqiAnswerLabel(index, value) {
      if (value == null || value === '') return '';
      if (index === 6) {
        if (String(value).startsWith('No|')) {
          return dlqiQ7Label('No', String(value).slice(3));
        }
        return String(value);
      }
      const found = dlqiOptionsFor(index).find(o => typeof o === 'object' && o.value === String(value));
      return found ? found.text : String(value);
    }


    // Una respuesta ausente nunca se puntúa como cero en este candidato.
    function resumir(leer) {
      const answers = [];
      DLQI_QUESTIONS.forEach((text, index) => {
        const item = index + 1;
        const a = leer({ id: item, text });
        if (!a || !['number','string'].includes(typeof a.score) || !/^[0-3]$/.test(String(a.score))) return;
        answers.push({ item, score: Number(a.score), response: a.text });
      });
      const complete = answers.length === DLQI_QUESTIONS.length;
      return { instrument: 'DLQI', instrumentVersion: VERSION, complete, answeredCount: answers.length,
        value: complete ? answers.reduce((sum, a) => sum + a.score, 0) : null, answers };
    }

    function dlqiResult(read) {
      const result = resumir(q => {
        const i = q.id - 1;
        if (i !== 6) return { score: dlqiScoreValue(read(dlqiKey(i)), i) };
        return { score: dlqiScore7(read('extra_dlqi_q7_main'), read('extra_dlqi_q7_detail')) };
      });
      return Object.freeze({ state: result.complete ? 'complete' : result.answeredCount ? 'partial' : 'empty',
        answered: result.answeredCount, total: result.value });
    }
    function dlqiResultText(result) {
      if (!result || result.state === 'empty')
        return 'Sin respuestas · sin total.';
      if (result.state === 'partial')
        return result.answered + '/10 respuestas · cuestionario incompleto; sin total.';
      return 'Suma técnica de prueba: ' + result.total + '/30 · no homologada clínicamente · sin interpretación.';
    }

    [MDHAQ_ITEMS, DLQI_OPTIONS_FULL, DLQI_OPTIONS_NO_RELATION, DLQI_Q7_DETAIL_OPTIONS].forEach(items => {
        items.forEach(Object.freeze);
        Object.freeze(items);
    });
    // Misma escala 0–10. Mantener la precisión histórica de cada control.
    const eva = Object.freeze({
        min: 0, max: 10,
        enteros: Object.freeze(Array.from({ length: 11 }, (_, i) => String(i))),
        configurar(control) {
            if (!control) return;
            control.min = String(this.min);
            control.max = String(this.max);
            control.step = control.type === 'range' ? '1' : '0.1';
        }
    });
    // Leyendas del contexto demo histórico. No interpretar la suma del candidato.
    const tramos = [
        [0, 1, 'Sin efecto', 'low'], [2, 5, 'Efecto pequeño', 'low'],
        [6, 10, 'Efecto moderado', 'moderate'], [11, 20, 'Efecto grave', 'high'],
        [21, 30, 'Efecto muy grave', 'severe']
    ];
    const leyendaDemo = 'DLQI: ' + tramos.map(([a,b,label]) => a+'-'+b+' '+label.toLowerCase()).join(' · ');
    function tramoDemo(value) {
        if (!['string','number'].includes(typeof value) || !/^[0-9]{1,2}$/.test(String(value))) return null;
        const tramo = tramos.find(([a,b]) => value >= a && value <= b);
        if (!tramo) return null;
        const [a,b,text,level] = tramo;
        return { text, label: text + ' — demo (' + a + '-' + b + ')', cssClass: 'threshold-' + level };
    }
    root.NexusCuestionarios = Object.freeze({
        eva,
        mdhaq: Object.freeze({ ids: mdhaqIds, fnRaw, items: MDHAQ_ITEMS, leyenda: MDHAQ_LEYENDA, pintar: pintarMdhaq }),
        dlqi: Object.freeze({
            leyendaDemo, tramoDemo,
            DLQI_WARNING, DLQI_QUESTIONS, DLQI_OPTIONS_FULL,
            DLQI_OPTIONS_NO_RELATION, DLQI_Q7_MAIN_OPTIONS, DLQI_Q7_DETAIL_OPTIONS,
            dlqiKey, dlqiOptionsFor, dlqiScoreValue,
            dlqiQ7Composite, dlqiQ7Label, dlqiAnswerLabel,
            dlqiResult, dlqiResultText, VERSION,
            Q7_DETAIL_TEXT, dlqiScore7, resumir
        })
    });
})(globalThis);
