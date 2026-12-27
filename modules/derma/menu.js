// Reuse the two Reuma navigation groups without enabling any Reuma route.
import { MENUS as common } from '../nexus/menus.js';
// El orden puede cambiar. Nunca heredar destinos de otra especialidad.
const routes = new Map([
  ['reuma_index.html','inicio'],
  ['primera_visita.html','primera'],
  ['seguimiento.html','seguimiento'],
  ['estadisticas.html','estadisticas'],
  ['manage_professionals.html','profesionales'],
]);
export const MENUS = Object.freeze({
  derma: {
    producto:'DermaNEXus', titulo:'Dermatología', icono:'fa-stethoscope',
    secciones:common.reuma.secciones.map(section=>({
      titulo:section.titulo,
      enlaces:section.enlaces.map(item=>({...item, href:routes.get(item.href) || 'pendiente'}))
    }))
  }
});
