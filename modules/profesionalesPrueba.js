/* #1054/#1063 (decisión de Sil, 09-12): lista central de profesionales de prueba.
   Las mismas 11 personas en todos los hospitales y módulos; todos se conocen y
   saben que es una prueba. Script clásico (sin import/export): solo datos
   sintéticos, sin lógica de sesión. Se carga con defer antes de dataManager. */
(function () {
    'use strict';

    window.NexusProfesionales = Object.freeze([
        'Eugenio Chamizo',
        'Raúl Veroz',
        'Cristina Rodríguez',
        'Cristina Caba',
        'Paula Pérez',
        'Luis Carlos Fernández',
        'Jesús Luis',
        'Luis Díaz',
        'Juan Miguel Espina',
        'Juan Francisco Rangel',
        'Esther Espejo'
    ]);
})();
