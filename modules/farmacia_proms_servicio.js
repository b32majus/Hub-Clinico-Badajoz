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

    root.FarmaciaPromsServicio = {
        areaDeServicio: areaDeServicio,
        MDHAQ_ITEMS: MDHAQ_ITEMS,
        MDHAQ_LEYENDA: MDHAQ_LEYENDA,
        pintarMdhaq: pintarMdhaq,
        leerMdhaq: leerMdhaq,
        calcularRapid3: calcularRapid3
    };
})(window);
