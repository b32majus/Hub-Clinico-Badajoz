// Turno de demostración de DermaNEXus: clave propia de pestaña, versión,
// profesional de prueba y libro sintético incorporado. Solo sessionStorage,
// nunca localStorage. Los fallos de cuota o almacenamiento se devuelven sin
// lanzar para que la pantalla conserve los datos en memoria y avise.
export const CLAVE_SESION_DERMA = 'DermaNexus_D02_Sesion';
export const VERSION_SESION_DERMA = 1;
export const LIBRO_SINTETICO_DERMA = Object.freeze({
  id: 'DEMO-LIBRO-DERMA-PSO-01',
  etiqueta: 'Libro sintético incorporado Derma · HS (DEMO-HS-001) y PsO (DEMO-PSO-001 y DEMO-PSO-002)'
});
export const PROFESIONALES_DEMO = Object.freeze([
  'Profesional DEMO A',
  'Profesional DEMO B'
]);

export function profesionalesPrueba() {
  return PROFESIONALES_DEMO;
}

export function turnoValido(turno) {
  if (!turno || typeof turno !== 'object' || Array.isArray(turno)) return false;
  const pro = turno.profesional;
  const book = turno.libro;
  return typeof pro === 'string' && PROFESIONALES_DEMO.includes(pro)
    && book === LIBRO_SINTETICO_DERMA.id;
}

export function leerSesionDerma() {
  try {
    const raw = window.sessionStorage.getItem(CLAVE_SESION_DERMA);
    if (!raw) return { status: 'empty' };
    let data;
    try { data = JSON.parse(raw); } catch { return { status: 'invalid', reason: 'JSON no legible' }; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { status: 'invalid', reason: 'Formato de sesión no válido' };
    if (data.version !== VERSION_SESION_DERMA) return { status: 'invalid', reason: 'Versión de sesión incompatible' };
    if (!turnoValido(data.turno)) return { status: 'invalid', reason: 'Turno incompatible' };
    return { status: 'ok', data };
  } catch (error) {
    return { status: 'unavailable', error };
  }
}

export function guardarSesionDerma(payload) {
  try {
    window.sessionStorage.setItem(CLAVE_SESION_DERMA, JSON.stringify(payload));
    return { ok: true };
  } catch (error) {
    return { ok: false, error };
  }
}

export function limpiarSesionDerma() {
  try { window.sessionStorage.removeItem(CLAVE_SESION_DERMA); return true; }
  catch { return false; }
}

export function esErrorCuota(error) {
  if (!error) return false;
  const name = String(error.name || '');
  const code = Number(error.code || 0);
  return name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' || code === 22 || code === 1014;
}
