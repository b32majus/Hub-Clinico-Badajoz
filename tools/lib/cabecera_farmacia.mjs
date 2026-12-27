import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';

const XLSX = createRequire(import.meta.url)('../../vendor/sheetjs/xlsx.full.min.js');
const libro = XLSX.read(readFileSync(new URL('../../templates/PROMueve_FH_Continuidad_DEMO.xlsx',import.meta.url)),{type:'buffer',sheetRows:1});
const [fila] = XLSX.utils.sheet_to_json(libro.Sheets['01_DERMA'],{header:1});
if (fila.length !== 168) throw new Error('Cabecera FH incompatible');
export function cabeceraFarmacia() { return fila.slice(); }
