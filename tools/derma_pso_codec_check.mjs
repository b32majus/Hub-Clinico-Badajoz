// #1173. Filas sintéticas en memoria. No se accede a Excel ni a la aplicación.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {createCodec} from '../modules/derma/pso_excel_codec.js';
const source = name=>JSON.parse(fs.readFileSync(new URL('./fixtures/derma-pso/'+name+'.json', import.meta.url),'utf8'));
const c=createCodec(source('contrato'),async s=>createHash('sha256').update(s).digest('hex'));
const casos=source('visitas');
for (const fields of casos) {
 const clean={...fields};
 const act=c.fromFields(clean), row=await c.encode(act);
 assert.equal(row.length,230);
 assert.deepEqual(c.toFields(await c.decode(row)),Object.fromEntries(Object.entries(clean).filter(([k,v])=>v!=='')));
}
const q={...casos.find(o=>o.dlqi_total==='11')};
assert.equal(q.Version_DLQI, globalThis.NexusCuestionarios.dlqi.VERSION);
assert.throws(()=>c.fromFields({...q,dlqi_total:'1'}));
assert.throws(()=>c.fromFields({...q,dlqi_q7_main:'Sí'}));
assert.throws(()=>c.fromFields({...q,dlqi_q9:''}));
console.log('PASS',casos.length,'filas de 230 columnas y 3 rechazos de DLQI');
