// Historia PsO sintética incorporada al libro de demostración de DermaNEXus.
// Solo para el paciente DEMO-PSO-001. No es historia clínica real ni fuente
// asistencial. La precarga permitida es explícita, revisable y limitada a dos
// campos; los antecedentes permanecen separados y no se arrastran mediciones
// ni decisiones.
export const HISTORIA_PSO_SINTETICA = Object.freeze({
  'DEMO-PSO-001': Object.freeze({
    sourceId: 'DEMO-HIST-PSO-001-20260110',
    source: 'Libro sintético incorporado Derma · Historia PsO DEMO',
    provenance: 'Procedencia: libro sintético local de Dermatología. Registro de demostración, no historia clínica.',
    patientCip: 'DEMO-PSO-001',
    pathology: 'pso',
    date: '2026-01-10',
    visitType: 'primera',
    // Antecedentes separados de la visita actual: solo lectura, nunca respuestas actuales.
    antecedents: Object.freeze({
      antecedentes_familiares_psoriasis: '1',
      fecha_inicio_psoriasis: '2018-05-01',
      fecha_diagnostico_psoriasis: '2018-06-15',
      tratamiento_previo: '1',
      tipo_tratamiento_previo: 'Tópico',
      tratamiento_previo_detalle: 'Corticoides tópicos y fototerapia (antecedente sintético)',
      respuesta_previa: 'Parcial (sintético)'
    }),
    // Datos de la última visita compatible. No hay mediciones ni decisiones arrastrables.
    lastVisit: Object.freeze({
      fecha: '2026-01-10',
      comorb_hta: '1',
      loc_cuero_cabelludo: '1'
      // No consta tratamiento actual explícito: se deja vacío, no se busca en otro sitio.
    }),
    // Únicos campos autorizados a precarga revisable en Seguimiento.
    prefill: Object.freeze({
      comorb_hta: '1',
      loc_cuero_cabelludo: '1'
    }),
    prefillNotes: Object.freeze({
      comorb_hta: 'Hipertensión arterial: presente en la historia sintética del 10-01-2026.',
      loc_cuero_cabelludo: 'Cuero cabelludo: afectación presente en la historia sintética del 10-01-2026.'
    })
  })
});

export const CAMPOS_PRECARGA_AUTORIZADOS = Object.freeze(['comorb_hta', 'loc_cuero_cabelludo']);

export function historiaSinteticaPara(patientCip, pathology, visitType) {
  if (pathology !== 'pso' || visitType !== 'seguimiento') return null;
  return HISTORIA_PSO_SINTETICA[patientCip] || null;
}

export function fechaIsoValida(value) {
  if (typeof value !== 'string' || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  if (y < 1900 || y > 2100) return false;
  const test = new Date(Date.UTC(y, m - 1, d));
  return test.getUTCFullYear() === y && test.getUTCMonth() === m - 1 && test.getUTCDate() === d;
}

export function fechaVisitaPosterior(fechaVisita, fechaHistoria) {
  return fechaIsoValida(fechaVisita) && fechaIsoValida(fechaHistoria) && fechaVisita > fechaHistoria;
}

export function tratamientoActualExplicito(historia) {
  if (!historia || !historia.lastVisit || typeof historia.lastVisit !== 'object') return '';
  if (!Object.hasOwn(historia.lastVisit, 'tratamientoActual')) return '';
  const value = historia.lastVisit.tratamientoActual;
  return typeof value === 'string' ? value.trim() : '';
}

export function fechaInicioTratamientoExplicita(historia) {
  if (!historia || !historia.lastVisit || typeof historia.lastVisit !== 'object') return '';
  const value = historia.lastVisit.fechaInicioTratamiento;
  return typeof value === 'string' && fechaIsoValida(value) ? value : '';
}
