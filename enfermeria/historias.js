// Casos sintéticos alineados con los encargos de preconsulta. No son protocolos.
export const historias = [
  {
    codigo:'014', dx:'ar', nombre:'Artritis reumatoide', centro:'Badajoz', encargo:'D-014',
    motivo:'Preparar la revisión con Reuma', pro:'RAPID3', valores:[14,11,9],
    tratamiento:'Tratamiento A registrado el 16/03 por Reumatología.',
    estudio:'Informe de estudio previo disponible en el ejemplo.',
    tecnica:'La paciente realizó la práctica con ayuda.', refuerzo:'Práctica autónoma observada en la paciente.',
    incidencia:'Pregunta cómo llevar los resultados a la revisión.', tarea:'Revisar el cuestionario antes de la cita'
  },
  {
    codigo:'025', dx:'aps', nombre:'Artritis psoriásica', centro:'Badajoz', encargo:'SOL-025',
    motivo:'Distinguir dispensación, técnica e inicio', pro:'RAPID3', valores:[12,12,null],
    tratamiento:'Farmacia registró la dispensación el 10/12. Inicio sin confirmar.',
    estudio:'Constan informes de pruebas. No consta una decisión de inicio.',
    tecnica:'Sesión informativa con la persona cuidadora.', refuerzo:'La persona cuidadora practicó con ayuda. Técnica del paciente sin verificar.',
    incidencia:'Se solicita otra sesión con dispositivo de práctica.', tarea:'Concertar la comprobación de técnica con el paciente'
  },
  {
    codigo:'032', dx:'espa', nombre:'Espondiloartritis axial', centro:'Mérida', encargo:'SOL-032',
    motivo:'Recuperar pruebas y cita de Preventiva', pro:'BASFI', valores:[6,5,null],
    tratamiento:'Sin inicio documentado en la solicitud de Reumatología del 01/12.',
    estudio:'Se solicitó IGRA. Faltan el resultado y la confirmación de cita en Preventiva.',
    tecnica:'Se explicó el circuito de pruebas.', refuerzo:'Se repasó cómo consultar las citas. Técnica sin evaluar.',
    incidencia:'No se localizó el informe en la revisión documental.', tarea:'Recuperar el resultado y comprobar la cita'
  },
  {
    codigo:'046', dx:'les', nombre:'Lupus eritematoso sistémico', centro:'Mérida', encargo:'REV-046',
    motivo:'Seguimiento telefónico y uso del tratamiento', pro:'EVA LES', valores:[5,4,4],
    tratamiento:'Tratamiento B registrado el 14/02 por Reumatología.',
    estudio:'Sin información de pruebas previas en este episodio.',
    tecnica:'Se revisó el registro de dudas con la paciente.', refuerzo:'La paciente explica su plan de seguimiento. Sin práctica de dispositivo.',
    incidencia:'Primer intento telefónico sin respuesta. Se acordó una nueva llamada en el contacto posterior.', tarea:'Revisar las dudas de uso en la próxima llamada'
  },
  {
    codigo:'058', dx:'sjogren', nombre:'Sjögren', centro:'Cáceres', encargo:'DEM-058',
    motivo:'Devolver una consulta a demanda', pro:'ESSPRI', valores:[6,5,6],
    tratamiento:'Sin información de tratamiento en este ejemplo.',
    estudio:'No consta estudio previo en esta fuente.',
    tecnica:'Educación sobre el registro de síntomas.', refuerzo:'La paciente identifica el canal de consulta. Técnica sin evaluar.',
    incidencia:'Llamada sobre sequedad pendiente de respuesta.', tarea:'Devolver la llamada y documentar el resultado'
  }
];

export function antecedentes(p) {
  const medidas = i => p.valores[i] === null ? [] :
    [{instrumento:p.pro, total:p.valores[i], estado:'Registrado', origen:'Ejemplo de cuestionario'}];
  // Cada fila es un contacto. Las actuaciones conservan sus propios resultados.
  return [
    ['01-12',1,'Presencial','Valoración inicial','Cuestionario inicial registrado.',medidas(0)],
    ['03-20',4,'Presencial','Educación',p.tecnica,[]],
    ['06-08',2,'Presencial','Seguimiento','Se revisa la evolución con la persona atendida.',medidas(1)],
    ['12-02',3,'Revisión documental','Estudio previo',p.estudio,[]],
    ['12-11',4,'Presencial','Refuerzo',p.refuerzo,[]],
    ['12-18',6,p.dx==='espa'?'Revisión documental':'Teléfono','Incidencia',p.incidencia,[]],
    ['12-21',2,'Teléfono','Seguimiento',p.dx==='les'?'Se contactó con la paciente y se acordó otra llamada.':'Se revisó el plan de seguimiento.',medidas(2)],
    ['12-23',0,'Revisión documental','Tratamiento',p.tratamiento,[],p.tarea]
  ].map(([dia,modulo,canal,tema,resultado,medidas,accion],i) => ({
    id:'H-'+p.codigo+'-'+i, paciente:'DEMO-'+p.codigo, centro:p.centro, patologia:p.dx,
    episodio:i<3?'REV-INICIAL-'+p.codigo:p.encargo, fecha:'2026-'+dia, hora:'10:00',
    canal, autor:i%2?'ENF-DEMO-02':'ENF-DEMO-01', modulo, medidas,
    datos:{identidad:'Comprobada',fuente:'Antecedente ficticio',tema,resultado},
    resultados:[{tema,resultado,tarea:accion?{accion,responsable:'Enfermería de Reuma',fecha:'2026-12-28'}:null}]
  }));
}
