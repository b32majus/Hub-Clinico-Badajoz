// Grupos de chips de PsO independientes por bloque. No mezclar bloques:
// cada grupo marca negativos solo de sus claves presentes y aplicables.
import { PSO_VALME_FIELDS } from './pso_valme_fields.js';

const keysOf = prefix => PSO_VALME_FIELDS.filter(f => f.kind === 'triestado' && f.key.startsWith(prefix)).map(f => f.key);

export const GRUPOS_CHIPS = Object.freeze({
  '02 Historia de PsO': Object.freeze([
    Object.freeze({ id: 'antecedentesFamiliares', label: 'Antecedentes familiares de psoriasis', keys: Object.freeze(['antecedentes_familiares_psoriasis']), tipo: 'binario' }),
    Object.freeze({ id: 'desencadenantes', label: 'Desencadenantes referidos', keys: Object.freeze(keysOf('desenc_')), tipo: 'multiple', ninguna: 'Ninguna' }),
    Object.freeze({ id: 'tratamientoPrevio', label: 'Tratamiento previo', keys: Object.freeze(['tratamiento_previo']), tipo: 'binario' })
  ]),
  '03 Comorbilidades': Object.freeze([
    Object.freeze({ id: 'comorbilidades', label: 'Comorbilidades', keys: Object.freeze(keysOf('comorb_')), tipo: 'multiple', ninguna: 'Ninguna' })
  ]),
  '04 Localizaciones': Object.freeze([
    Object.freeze({ id: 'localizaciones', label: 'Localizaciones', keys: Object.freeze(keysOf('loc_')), tipo: 'multiple', ninguna: 'Sin hallazgos' })
  ]),
  '05 Exploración/PASI': Object.freeze([
    Object.freeze({ id: 'afectacionUngueal', label: 'Afectación ungueal', keys: Object.freeze(['afectacion_ungueal']), tipo: 'binario' })
  ]),
  '06 Síntomas': Object.freeze([
    Object.freeze({ id: 'sintomas', label: 'Síntomas cutáneos referidos', keys: Object.freeze(keysOf('') .filter(k => ['escozor', 'fisuracion', 'sangrado'].includes(k))), tipo: 'multiple', ninguna: 'Ninguna' })
  ]),
  '09 Derivaciones/plan': Object.freeze([
    Object.freeze({ id: 'derivacionDermaReuma', label: 'Derivación Derma–Reuma realizada', keys: Object.freeze(['derivacion_derma_reuma']), tipo: 'binario' })
  ])
});

export function gruposDeSeccion(section) {
  return GRUPOS_CHIPS[section] || [];
}

export function grupoDeClave(key) {
  for (const groups of Object.values(GRUPOS_CHIPS)) {
    for (const group of groups) {
      if (group.keys.includes(key)) return group;
    }
  }
  return null;
}
