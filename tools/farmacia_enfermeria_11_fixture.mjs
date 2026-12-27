// Libro sintético mínimo. Conserva las fórmulas de referencia de la plantilla v11.1.
export function libro11(XLSX) {
  const b = XLSX.utils.book_new();
  for (const [j,name] of ['DERMATOLOGÍA','REUMATOLOGÍA','DIGESTIVO'].entries()) {
    const headers = ['CIP','Patología','Fármaco','Fecha inclusión','Analítica','IGRA','VHB','VHC','VIH','Varicela','Parotiditis','Sarampión','Rubéola','Herpes zóster','Med. Preventiva / AP / Estado vacunal','Apto para iniciar desde','Estado','Fecha OK proceso','Observación prebiológico','Motivo de vigilancia o bloqueo','Servicio','solicitud_id'];
    const r = ['DEMO-CIP-ENF11', ['HS','AR','Enfermedad de Crohn'][j],'OTRO / NO LISTADO',46023,'OK','POSITIVO - PROFILAXIS REALIZADA','NEGATIVO','NEGATIVO','NEGATIVO','Sí','No','','','Sí','OK prebiológico','',['OK FARMACIA','BLOQUEADO','EN VIGILANCIA'][j],46024,'Texto de ejemplo',['','Bloqueo vacunal','IGRA pendiente'][j],name,'SOL-'+['DER','REU','DIG'][j]+'-000001'];
    if(j===1) r[14]='Bloqueo';
    if(j===2) r[5]='PENDIENTE';
    if (j===0) r[2]='Adalimumab';
    const sh=XLSX.utils.aoa_to_sheet([[],[],[],[],headers,r]);
    sh['!ref']='A1:V6';
    sh.Q6.f="IFERROR(IF($A6=\"\",\"\",IF(OR($E6=\"ALTERADA / REVISIÓN MÉDICA\",$O6=\"Bloqueo\",OR($F6=\"POSITIVO\",AND(OR($G6=\"POSITIVO\",$H6=\"POSITIVO\",$I6=\"POSITIVO\"),$E6=\"NO PRECISA\"))),\"BLOQUEADO\",IF($T6=\"\",\"OK FARMACIA\",\"EN VIGILANCIA\"))),\"BLOQUEADO\")";
    sh.T6.f="IFERROR(IF($A6=\"\",\"\",IF($E6=\"ALTERADA / REVISIÓN MÉDICA\",\"Revisión médica pendiente\",IF($O6=\"Bloqueo\",\"Bloqueo vacunal\",IF(OR($F6=\"POSITIVO\",AND(OR($G6=\"POSITIVO\",$H6=\"POSITIVO\",$I6=\"POSITIVO\"),$E6=\"NO PRECISA\")),IF($F6=\"POSITIVO\",\"IGRA positivo pendiente de resolución\",\"Revisar conformidad de la analítica\"),IF($V6=\"\",\"Falta ID · revisar alta\",IF($B6=\"\",\"Falta patología\",IF(COUNTIF(Farmacos,$C6)<>1,\"Revisar fármaco\",IF(AND($C6=\"OTRO / NO LISTADO\",LEN(TRIM($S6))=0),\"Especificar fármaco en observación\",IF(NOT(OR($F6=\"NEGATIVO\",$F6=\"POSITIVO\",$F6=\"NO PRECISA\",$F6=\"POSITIVO - PROFILAXIS REALIZADA\")),\"IGRA pendiente\",IF(NOT(OR($G6=\"NEGATIVO\",$G6=\"POSITIVO\",$G6=\"NO PRECISA\")),\"VHB pendiente\",IF(NOT(OR($H6=\"NEGATIVO\",$H6=\"POSITIVO\",$H6=\"NO PRECISA\")),\"VHC pendiente\",IF(NOT(OR($I6=\"NEGATIVO\",$I6=\"POSITIVO\",$I6=\"NO PRECISA\")),\"VIH pendiente\",IF(NOT(OR($E6=\"OK\",$E6=\"NO PRECISA\")),\"Analítica pendiente\",IF(NOT(OR($O6=\"OK prebiológico\",$O6=\"No precisa\")),\"Estado vacunal pendiente\",IF(AND($P6<>\"\",NOT(ISNUMBER($P6))),\"Revisar fecha de inicio\",IF($P6>TODAY(),\"En espera hasta la fecha de inicio\",\"\")))))))))))))))),\"Revisar datos\")";
    XLSX.utils.book_append_sheet(b,sh,name);
  }
  return b;
}

export function agregarRen(b,entradas,XLSX) {
    for (const [j,nom] of ['DERMATOLOGÍA','REUMATOLOGÍA','DIGESTIVO'].entries()) {
        const cab = ['CIP','Fármaco','Caduca el','ID renovación','Estado','Confirmación','Fecha efectiva','Observación','Días','Control'];
        const respuestas = j ? [] : entradas;
        const hoja = XLSX.utils.aoa_to_sheet([[],[],[],[],cab,...respuestas]);
        hoja['!ref']='A1:J'+(5+respuestas.length);
        XLSX.utils.book_append_sheet(b,hoja,'REN_'+nom);
    }
    return b;
}
