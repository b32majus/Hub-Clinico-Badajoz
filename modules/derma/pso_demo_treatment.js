// Catálogo local de demostración para el buscador de tratamientos de PsO.
// Sin red, sin AEMPS y sin datos reales. Los nombres de medicamentos reales
// son SOLO identificadores y no tienen presentaciones ni propuestas asociadas.
// Las propuestas de dosis/vía se demuestran únicamente con productos ficticios
// (Ensayo A y Ensayo B) y presentaciones DEMO inequívocas en unidades DEMO.
export const FAMILIAS_TRATAMIENTO = Object.freeze([
  { key: 'topicos', name: 'Tópicos' },
  { key: 'sinteticos_convencionales', name: 'Sistémicos convencionales' },
  { key: 'biologicos', name: 'Biológicos' },
  { key: 'fototerapia', name: 'Fototerapia' }
]);

export const CATALOGO_LOCAL_DERMA = Object.freeze([
  { nombre: 'Corticoides Tópicos', familia: 'topicos', demo: true, presentaciones: [] },
  { nombre: 'Calcipotriol/Betametasona', familia: 'topicos', demo: true, presentaciones: [] },
  { nombre: 'Tacrolimus Tópico', familia: 'topicos', demo: true, presentaciones: [] },
  { nombre: 'Metotrexato', familia: 'sinteticos_convencionales', demo: true, presentaciones: [] },
  { nombre: 'Ciclosporina', familia: 'sinteticos_convencionales', demo: true, presentaciones: [] },
  { nombre: 'Acitretina', familia: 'sinteticos_convencionales', demo: true, presentaciones: [] },
  { nombre: 'Apremilast', familia: 'sinteticos_convencionales', demo: true, presentaciones: [] },
  {
    nombre: 'Ensayo A', familia: 'sinteticos_convencionales', demo: true,
    presentaciones: [{
      id: 'DEMO-DERM-PRES-ENSAYO-A', etiqueta: 'Presentación DEMO · vial ficticio · 10 unidades DEMO',
      dosis: '5 unidades DEMO', vias: ['Vía DEMO única']
    }]
  },
  {
    nombre: 'Ensayo B', familia: 'sinteticos_convencionales', demo: true,
    presentaciones: [{
      id: 'DEMO-DERM-PRES-ENSAYO-B', etiqueta: 'Presentación DEMO · dispositivo ficticio · 20 unidades DEMO',
      dosis: '10 unidades DEMO', vias: ['Vía DEMO oral', 'Vía DEMO inyectable']
    }]
  },
  { nombre: 'Adalimumab', familia: 'biologicos', demo: true, presentaciones: [] },
  { nombre: 'Secukinumab', familia: 'biologicos', demo: true, presentaciones: [] },
  { nombre: 'Ixekizumab', familia: 'biologicos', demo: true, presentaciones: [] },
  { nombre: 'Guselkumab', familia: 'biologicos', demo: true, presentaciones: [] },
  { nombre: 'Fármaco biológico sin presentación demo', familia: 'biologicos', demo: true, presentaciones: [] },
  { nombre: 'UVB Banda Estrecha', familia: 'fototerapia', demo: true, presentaciones: [] },
  { nombre: 'PUVA', familia: 'fototerapia', demo: true, presentaciones: [] },
  { nombre: 'Excimer', familia: 'fototerapia', demo: true, presentaciones: [] }
]);

function normalizar(texto) {
  return String(texto == null ? '' : texto).trim().toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function buscarDemoTratamientos(familia, texto) {
  const consulta = normalizar(texto);
  const resultados = [];
  for (const item of CATALOGO_LOCAL_DERMA) {
    if (familia && item.familia !== familia) continue;
    const matchNombre = !consulta || normalizar(item.nombre).includes(consulta);
    const presentaciones = Array.isArray(item.presentaciones) ? item.presentaciones : [];
    if (!presentaciones.length) {
      if (matchNombre) {
        resultados.push({
          nombre: item.nombre, familia: item.familia, demo: item.demo,
          presentacionId: '', presentacionEtiqueta: '', dosis: '', vias: []
        });
      }
      continue;
    }
    for (const pres of presentaciones) {
      if (!matchNombre && !normalizar(pres.etiqueta).includes(consulta)) continue;
      resultados.push({
        nombre: item.nombre, familia: item.familia, demo: item.demo,
        presentacionId: pres.id, presentacionEtiqueta: pres.etiqueta,
        dosis: pres.dosis || '', vias: Array.isArray(pres.vias) ? pres.vias.slice() : []
      });
    }
  }
  return resultados.slice(0, 12);
}

export function propuestaDesdeResultado(resultado) {
  if (!resultado || !resultado.presentacionId) return null;
  const via = Array.isArray(resultado.vias) && resultado.vias.length === 1 ? resultado.vias[0] : '';
  return {
    dosis: typeof resultado.dosis === 'string' ? resultado.dosis : '',
    via
  };
}
