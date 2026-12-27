// Libro sintético mínimo. Fechas y líneas explícitas, sin depender de la demo JSON.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { cabeceraFarmacia } from './cabecera_farmacia.mjs';
import { identificarFH } from './entrada_fh.mjs';
const require = createRequire(import.meta.url);
const XLSX = require('../../vendor/sheetjs/xlsx.full.min.js');
require('../../scripts/farmacia_export_v2_core.js');
export async function estadisticasTres(page,url) {
    const core=globalThis.FarmaciaExportV2Core;
    const rows=[cabeceraFarmacia()];
    for(const [id,date,molecules,movement] of [
        ['001','2026-06-01',['Adalimumab','Secukinumab'],'dose_change'],
        ['003','2026-05-01',['Adalimumab'],'other'],
        ['004','2026-02-20',['Rituximab'],'dose_change'],
        ['004','2026-06-09',['Abatacept','Belimumab'],'schedule_change']
    ]) {
        const {event,rowPayloads}=JSON.parse(readFileSync(new URL('../../data/demo/farmacia/export_v2/followup_event_v2.json',import.meta.url)));
        const key=id+'-'+date;
        Object.assign(event,{event_id:'event-'+key,source_event_id:'source-'+key,patient_id:'patient-'+id,
            identifier_system:'urn:cip:synthetic',identifier_value:'CIP-DEMO-FH-'+id,visit_id:'visit-'+key,
            occurred_at:date+'T10:00:00Z',recorded_at:date+'T10:30:00Z',visit_date:date,proms_json:null,adverse_event_id:null,adverse_event_status:"not_recorded",adverse_event_suspects_json:null,causality_assessments_json:null});
        const lines=molecules.map((name,i)=>({...rowPayloads[0],rowKey:'line-'+key+i,
            treatment_id:'treatment-'+key+i,line_id:'line-'+key+i,line_role:i?'additional':'primary',
            is_primary_line:!i,active_at_event:true,line_status_at_event:'active',line_drug_name:'Marca '+key+i,
            line_active_ingredient:name,line_dose_text:id==='003'?'20 mg':'10 mg',line_route:id==='003'?'IV':'SC',
            line_schedule_code:id==='003'?'Q28D':'Q14D',line_schedule_label:id==='003'?'Cada 28 días':'Cada 14 días',
            therapeutic_movement_type:movement,movement_effective_date:date,suspension_status:'not_recorded'}));
        for(const row of core.projectEventRows(event,lines)){
            const cells=core.serializeRowToTsv(row).split('\t');
            rows.push(cells.concat(Array(168-cells.length).fill('')));
        }
    }
    const wb=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),'01_DERMA');
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([rows[0]]),'03_DIGESTIVO');
    await page.goto(new URL('farmacia_index.html',url).href);
    await identificarFH(page,{name:'cohorte-sintetica.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(XLSX.write(wb,{type:'array',bookType:'xlsx'}))});
    await page.goto(url);
}
