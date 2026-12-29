// Total de columnas de la fila de exportación de Reuma, leído del código (FINAL_V2_EXPORT_COLUMN_COUNT en
// modules/exportManager.js) para que las pruebas no lo copien a mano: al añadir columnas solo cambia el producto (#1150).
import { readFileSync } from 'node:fs';
const fuente = readFileSync(new URL('../modules/exportManager.js', import.meta.url), 'utf8');
const m = fuente.match(/const FINAL_V2_EXPORT_COLUMN_COUNT = (\d+);/);
if (!m) throw new Error('No encuentro FINAL_V2_EXPORT_COLUMN_COUNT en modules/exportManager.js');
export const COLUMNAS_EXPORT_REUMA = Number(m[1]);

// La fila entregada añade situación, analítica y decisiones por medicamento a la proyección interna V2.
import perfil from '../modules/reuma_visit_profile.js';
export const COLUMNAS_VISITA_COMPLETA = perfil.tratamiento.cabeceras.length;
