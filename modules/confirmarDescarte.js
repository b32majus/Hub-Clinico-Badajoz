// Confirmación sincrónica compartida por los cambios de paciente.
(function (root) {
    'use strict';
    root.NexusConfirmarDescarte = function () {
        return root.confirm('¿Cambiar de paciente? Aceptar descarta los datos sin guardar de la ficha actual. Cancelar permite seguir trabajando con ella.');
    };
})(window);
