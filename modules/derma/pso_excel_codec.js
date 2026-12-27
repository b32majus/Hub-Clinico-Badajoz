import { dlqiResult } from './pso_dlqi.js';
// Adaptador Excel aislado para DERMA.PSO.1-rc1 (D03.4).
// Sin dependencias externas, sin red, sin efectos y sin estado mutable.
//
// El contrato confiable se inyecta (objeto JSON aceptado para D03.3); nunca
// se toman cabeceras del libro ni de un objeto enviado por el usuario. El
// SHA-256 también se inyecta como función async (texto) => hex minúscula.
//
// Acto devuelto por fromFields()/decode() y aceptado por toFields()/encode():
//   {
//     context: { patientCip, patientName?, patientSex?, birthDate?, visitDate,
//                visitType, professionalName, professionalId, pathology,
//                consultationCode?, siteId, bookId, personaId, visitId },
//       Identidad y contexto de la visita. Los opcionales solo existen si
//       tienen valor (los vacíos no se rellenan).
//     answers: { ...claves clínicas D02... },
//       Respuestas clínicas con las claves del circuito: las columnas
//       compartidas por Primera/Seguimiento usan tx_primera_* o
//       tx_seguimiento_* (y extra_tx_... / extra_...); fecha_visita se
//       conserva como clave clínica D02. Nunca se guarda dlqi_q7 compuesto.
//     meta: { schemaVersion, revision, recordId, replacesRecordId?,
//             revisionReason?, authorId, authorName, preparedAt,
//             captureOrigin, pasiVersion, dlqiVersion,
//             lineIds?: { <familia>_<1..3>: 'DEMO-LIN-…' },
//             prefill?: { sourceRecordId, fields: ['cabecera', …] },
//             catalogFields?: ['cabecera', …] }
//       Trazabilidad, revisión, prefill y líneas. Control_Fila no se guarda:
//       se calcula en encode() y se verifica en decode().
//   }
//
// Las claves de `fields` son las 229 cabeceras semánticas (sin Control_Fila),
// con valores ya sin `t:` ni escapes y sin claves vacías. `toFields(act)` es
// la inversa exacta de `fromFields(fields)`.

const SUPPORTED_CONTRACT_VERSION = 'DERMA.PSO.1-rc1';
const PASI_VERSION = 'PASI-D02-DEMO-1';
const DLQI_VERSION = globalThis.NexusCuestionarios.dlqi.VERSION;
const EXCLUDED_ACTIVE = new Set(['Fuera', 'Historia', 'Bloqueado', 'Sin fuente', 'Referencia']);
const FAMILIES = ['topicos', 'sinteticos_convencionales', 'fototerapia', 'biologicos'];
const TEXT_DOMAINS = new Set(['Texto de hasta 100 caracteres', 'Texto', 'Texto literal']);

const CONTEXT_ENTRIES = [
  ['patientCip', 'ID_Paciente'],
  ['patientName', 'Nombre_Paciente'],
  ['patientSex', 'Sexo'],
  ['birthDate', 'Fecha_Nacimiento'],
  ['visitDate', 'Fecha_Visita'],
  ['visitType', 'Tipo_Visita'],
  ['professionalName', 'Profesional'],
  ['professionalId', 'ID_Profesional'],
  ['pathology', 'Diagnostico_Primario'],
  ['consultationCode', 'Codigo_Consulta'],
  ['siteId', 'ID_Centro'],
  ['bookId', 'ID_Libro'],
  ['personaId', 'ID_Persona'],
  ['visitId', 'ID_Visita']
];

const META_ENTRIES = [
  ['schemaVersion', 'Version_Esquema'],
  ['revision', 'Revision'],
  ['recordId', 'ID_Registro'],
  ['replacesRecordId', 'Sustituye_ID'],
  ['revisionReason', 'Motivo_Revision'],
  ['authorId', 'ID_Autor_Registro'],
  ['authorName', 'Autor_Registro'],
  ['preparedAt', 'Instante_Registro'],
  ['captureOrigin', 'Origen_Captura'],
  ['pasiVersion', 'Version_PASI'],
  ['dlqiVersion', 'Version_DLQI']
];

const CONTEXT_PROPS = new Set(CONTEXT_ENTRIES.map(e => e[0]));
const META_SIMPLE_PROPS = new Set(META_ENTRIES.map(e => e[0]));

export class DermaExcelCodecError extends Error {
  constructor(code, message, field) {
    super(message);
    this.name = 'DermaExcelCodecError';
    this.code = code;
    if (field !== undefined) this.field = field;
  }
}

function fail(code, message, field) {
  throw new DermaExcelCodecError(code, message, field);
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hasNonEmpty(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key) && obj[key] !== undefined && obj[key] !== null && obj[key] !== '';
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function escapeText(value) {
  return value
    .replace(/%/g, '%25')
    .replace(/\t/g, '%09')
    .replace(/\r/g, '%0D')
    .replace(/\n/g, '%0A');
}

function unescapeText(body, field) {
  let out = '';
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === '%') {
      const code = body.slice(i + 1, i + 3);
      if (code === '25') out += '%';
      else if (code === '09') out += '\t';
      else if (code === '0D') out += '\r';
      else if (code === '0A') out += '\n';
      else fail('INVALID_ENCODING', 'Secuencia de escape no admitida en ' + field, field);
      i += 2;
    } else if (ch === '\t' || ch === '\r' || ch === '\n') {
      fail('INVALID_ENCODING', 'Carácter de control sin escapar en ' + field, field);
    } else {
      out += ch;
    }
  }
  return out;
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const y = Number(value.slice(0, 4));
  const m = Number(value.slice(5, 7));
  const d = Number(value.slice(8, 10));
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function validUtc(value) {
  if (typeof value !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return false;
  const y = Number(value.slice(0, 4));
  const mo = Number(value.slice(5, 7));
  const d = Number(value.slice(8, 10));
  const h = Number(value.slice(11, 13));
  const mi = Number(value.slice(14, 16));
  const s = Number(value.slice(17, 19));
  if (y < 1900 || y > 2100 || mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || s > 59) return false;
  const probe = new Date(value);
  return !Number.isNaN(probe.getTime()) && probe.toISOString() === value;
}

function validInteger(value, min, max) {
  if (typeof value !== 'string') return false;
  if (min === 1) {
    if (!/^[1-9]\d*$/.test(value)) return false;
  } else if (!/^(?:0|[1-9]\d*)$/.test(value)) return false;
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < min) return false;
  if (max !== undefined && n > max) return false;
  return true;
}

function validDecimal(value, max) {
  if (typeof value !== 'string' || !/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(value)) return false;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= max;
}

function parseHeaderList(value, field) {
  if (typeof value !== 'string' || value === '') {
    fail('INVALID_HEADER_LIST', 'Lista de cabeceras vacía en ' + field, field);
  }
  const parts = value.split('|');
  if (parts.some(p => p === '')) {
    fail('INVALID_HEADER_LIST', 'Lista de cabeceras mal formada en ' + field, field);
  }
  return parts;
}

function validateDomain(column, value) {
  const h = column.h;
  const d = column.d;

  if (d === 'Fecha AAAA-MM-DD') {
    if (!validDate(value)) fail('INVALID_DATE', 'Fecha no válida en ' + h, h);
    return;
  }
  if (d === 'UTC AAAA-MM-DDThh:mm:ss.sssZ') {
    if (!validUtc(value)) fail('INVALID_UTC', 'Instante UTC no válido en ' + h, h);
    return;
  }
  if (d === 'Entero positivo') {
    if (!validInteger(value, 1)) fail('INVALID_INTEGER', 'Entero positivo no válido en ' + h, h);
    return;
  }
  if (d.startsWith('Texto DEMO- y')) {
    if (!/^DEMO-[A-Z0-9-]{3,24}$/.test(value)) fail('INVALID_DOMAIN', 'CIP sintético no válido en ' + h, h);
    return;
  }
  if (d.startsWith('DEMO-SITE- y')) {
    if (!/^DEMO-SITE-[A-Z0-9-]{2,32}$/.test(value)) fail('INVALID_DOMAIN', 'Centro sintético no válido en ' + h, h);
    return;
  }
  if (d.endsWith('…')) {
    const prefix = d.slice(0, -1);
    const re = new RegExp('^' + escapeRegex(prefix) + '[A-Z0-9-]+$');
    if (!re.test(value)) fail('INVALID_DOMAIN', 'Identificador sintético no válido en ' + h, h);
    return;
  }
  if (d === 'Código de configuración') {
    if (typeof value !== 'string' || value === '' || /[\t\r\n]/.test(value) || value.startsWith('=')) {
      fail('INVALID_DOMAIN', 'Código de consulta no válido en ' + h, h);
    }
    return;
  }
  if (d === 'Lista de cabeceras separadas por |') return;

  if (value.startsWith('=')) fail('FORMULA_REJECTED', 'Fórmula rechazada en ' + h, h);

  const intRange = /^Entero (\d+)–(\d+)$/.exec(d);
  if (intRange) {
    if (!validInteger(value, Number(intRange[1]), Number(intRange[2]))) {
      fail('INVALID_INTEGER', 'Entero fuera de rango en ' + h, h);
    }
    return;
  }
  const decRange = /^Decimal (\d+)–(\d+)/.exec(d);
  if (decRange) {
    if (!validDecimal(value, Number(decRange[1]) + 0 === 0 ? Number(decRange[2]) : Number(decRange[2]))) {
      fail('INVALID_DECIMAL', 'Decimal fuera de rango en ' + h, h);
    }
    return;
  }
  const catRange = /^Categoría (\d+)–(\d+)$/.exec(d);
  if (catRange) {
    if (!validInteger(value, Number(catRange[1]), Number(catRange[2]))) {
      fail('INVALID_CATEGORY', 'Categoría fuera de rango en ' + h, h);
    }
    return;
  }
  if (d.startsWith('1 sí · 0 no')) {
    if (value !== '0' && value !== '1') fail('INVALID_DOMAIN', 'Valor 0/1 no admitido en ' + h, h);
    return;
  }
  if (d.includes(' · ')) {
    const allowed = d.split(' · ');
    if (!allowed.includes(value)) fail('INVALID_DOMAIN', 'Valor fuera de dominio en ' + h, h);
    return;
  }
  if (value !== d) fail('INVALID_DOMAIN', 'Valor fuera de dominio en ' + h, h);
}

export function createCodec(contract, sha256) {
  if (!isPlainObject(contract) || contract.version !== SUPPORTED_CONTRACT_VERSION ||
      !Array.isArray(contract.columnas) || contract.columnas.length !== 230 ||
      !Array.isArray(contract.variables)) {
    fail('CONTRACT_INVALID', 'Contrato DERMA.PSO.1-rc1 no válido.');
  }
  if (typeof sha256 !== 'function') {
    fail('HASH_UNAVAILABLE', 'Se requiere la función sha256 inyectada.');
  }

  const columns = contract.columnas.map((col, index) => {
    if (!isPlainObject(col) || col.i !== index + 1 || typeof col.h !== 'string' || col.h === '' ||
        typeof col.d !== 'string' || !Array.isArray(col.keys)) {
      fail('CONTRACT_INVALID', 'Definición de columna no válida en posición ' + (index + 1) + '.');
    }
    return Object.freeze({
      i: col.i,
      h: col.h,
      d: col.d,
      keys: col.keys.slice(),
      text: TEXT_DOMAINS.has(col.d),
      maxText: col.d === 'Texto de hasta 100 caracteres' ? 100 : 20000
    });
  });
  if (columns[229].h !== 'Control_Fila') {
    fail('CONTRACT_INVALID', 'La última columna debe ser Control_Fila.');
  }
  const columnByHeader = new Map();
  for (const col of columns) {
    if (columnByHeader.has(col.h)) fail('CONTRACT_INVALID', 'Cabecera duplicada en contrato: ' + col.h);
    columnByHeader.set(col.h, col);
  }

  const variablesByHeader = new Map();
  for (const variable of contract.variables) {
    if (!isPlainObject(variable) || typeof variable.h !== 'string') continue;
    if (!variablesByHeader.has(variable.h)) variablesByHeader.set(variable.h, []);
    variablesByHeader.get(variable.h).push(variable);
  }

  function activeVariable(column, visit) {
    const field = visit === 'primera' ? 'p' : 's';
    const list = variablesByHeader.get(column.h) || [];
    return list.find(v => !EXCLUDED_ACTIVE.has(v[field])) || null;
  }

  const activeByVisit = { primera: new Map(), seguimiento: new Map() };
  const activeKeyToHeader = { primera: new Map(), seguimiento: new Map() };
  const answerKeyToHeader = { primera: new Map(), seguimiento: new Map() };
  for (const visit of ['primera', 'seguimiento']) {
    for (const col of columns) {
      const variable = activeVariable(col, visit);
      activeByVisit[visit].set(col.h, variable);
      if (variable && typeof variable.k === 'string') {
        activeKeyToHeader[visit].set(variable.k, col.h);
        if (!variable.k.startsWith('@') &&
            !['nusha', 'tipo_visita', 'fecha_visita'].includes(variable.k)) {
          answerKeyToHeader[visit].set(variable.k, col.h);
        }
      }
    }
  }

  const requiredByVisit = { primera: [], seguimiento: [] };
  for (const visit of ['primera', 'seguimiento']) {
    for (const col of columns) {
      if (col.h === 'Control_Fila') continue;
      const variable = activeByVisit[visit].get(col.h);
      if (variable && variable.a === 'Requerido') requiredByVisit[visit].push(col.h);
    }
  }

  const prefillAllowed = new Set();
  for (const variable of contract.variables) {
    if (variable && variable.t === 'Precarga revisable' && typeof variable.h === 'string' &&
        columnByHeader.has(variable.h)) {
      prefillAllowed.add(variable.h);
    }
  }
  if (prefillAllowed.size !== 34) {
    fail('CONTRACT_INVALID', 'El diccionario de precargas debe contener 34 campos.');
  }

  const lineKeyToHeader = new Map();
  for (const col of columns) {
    const m = /^ID_Linea_(topicos|sinteticos_convencionales|fototerapia|biologicos)_([123])$/.exec(col.h);
    if (m) lineKeyToHeader.set(m[1] + '_' + m[2], col.h);
  }

  function validatePairDate(fields) {
    if (hasNonEmpty(fields, 'Fecha_Nacimiento') && hasNonEmpty(fields, 'Fecha_Visita') &&
        fields.Fecha_Nacimiento > fields.Fecha_Visita) {
      fail('INVALID_DATE', 'Fecha_Nacimiento no puede ser posterior a Fecha_Visita.', 'Fecha_Nacimiento');
    }
  }

  function validateTextAndCell(col, value) {
    if (col.text) {
      if (value.length > col.maxText) {
        fail('TEXT_TOO_LONG', 'Texto demasiado largo en ' + col.h, col.h);
      }
      const cell = 't:' + escapeText(value);
      if (cell.length > 32767) fail('CELL_TOO_LONG', 'La celda codificada supera 32767 en ' + col.h, col.h);
    } else {
      if (value.length > 32767) fail('CELL_TOO_LONG', 'La celda supera 32767 en ' + col.h, col.h);
      if (/[\t\r\n]/.test(value)) fail('INVALID_DOMAIN', 'Carácter de control no admitido en ' + col.h, col.h);
      if (value.startsWith('=')) fail('FORMULA_REJECTED', 'Fórmula rechazada en ' + col.h, col.h);
    }
  }

  function validatePasi(fields) {
    const regions = [['cabeza', 1], ['brazos', 2], ['tronco', 3], ['piernas', 4]];
    let present = 0;
    let sum = 0;
    for (const [region, weight] of regions) {
      const eritema = fields['pasi_' + region + '_eritema'];
      const induracion = fields['pasi_' + region + '_induracion'];
      const escamas = fields['pasi_' + region + '_escamas'];
      const area = fields['pasi_' + region + '_area'];
      const values = [eritema, induracion, escamas, area];
      const count = values.filter(v => v !== undefined && v !== '').length;
      present += count;
      if (count === 4) {
        const severity = Number(eritema) + Number(induracion) + Number(escamas);
        if ((Number(area) === 0) !== (severity === 0)) {
          fail('INVALID_PASI', 'Componentes PASI incoherentes en ' + region + '.');
        }
        sum += weight * severity * Number(area);
      }
    }
    if (present === 16) {
      const expected = (sum / 10).toFixed(1);
      if (fields.pasi !== expected) {
        fail('INVALID_PASI', 'El total PASI no coincide con sus 16 componentes.', 'pasi');
      }
    } else if (hasNonEmpty(fields, 'pasi')) {
      fail('INVALID_PASI', 'PASI parcial no debe tener total.', 'pasi');
    }
  }

  function validateDlqi(fields) {
    if (hasNonEmpty(fields, 'dlqi_q7_detail') && fields.dlqi_q7_main !== 'No') {
      fail('INVALID_DLQI', 'El detalle DLQI 7 solo aplica cuando la respuesta principal es No.', 'dlqi_q7_detail');
    }
    const { answered, total } = dlqiResult(key => fields[key.replace(/^extra_/, '')]);
    if (answered === 10) {
      if (fields.dlqi_total !== String(total)) {
        fail('INVALID_DLQI', 'El total DLQI no coincide con sus 10 respuestas.', 'dlqi_total');
      }
    } else if (hasNonEmpty(fields, 'dlqi_total')) {
      fail('INVALID_DLQI', 'DLQI parcial no debe tener total.', 'dlqi_total');
    }
  }

  function validatePrefill(fields, visit) {
    const source = fields.Fuente_Precarga_ID;
    const listed = fields.Campos_Precargados;
    const hasSource = hasNonEmpty(fields, 'Fuente_Precarga_ID');
    const hasListed = hasNonEmpty(fields, 'Campos_Precargados');
    if (hasSource !== hasListed) {
      fail('INVALID_PREFILL', 'Fuente_Precarga_ID y Campos_Precargados deben ir juntos.');
    }
    if (!hasSource) return;
    if (visit !== 'seguimiento') fail('INVALID_PREFILL', 'Las precargas solo aplican a Seguimiento.');
    if (source === fields.ID_Registro) fail('INVALID_PREFILL', 'Una precarga no puede proceder de la propia fila.');
    const parts = parseHeaderList(listed, 'Campos_Precargados');
    const seen = new Set();
    let previousIndex = -1;
    for (const header of parts) {
      if (!prefillAllowed.has(header)) {
        fail('INVALID_PREFILL', 'Campo de precarga no permitido: ' + header, 'Campos_Precargados');
      }
      if (seen.has(header)) fail('INVALID_PREFILL', 'Campo de precarga duplicado: ' + header, 'Campos_Precargados');
      seen.add(header);
      const index = columnByHeader.get(header).i;
      if (index <= previousIndex) {
        fail('INVALID_PREFILL', 'Campos_Precargados debe ir en orden de columna.', 'Campos_Precargados');
      }
      previousIndex = index;
      if (!hasNonEmpty(fields, header)) {
        fail('INVALID_PREFILL', 'Precarga declarada sin valor en la fila: ' + header, 'Campos_Precargados');
      }
    }
  }

  function validateCatalog(fields) {
    if (!hasNonEmpty(fields, 'Campos_Catalogo')) return;
    const parts = parseHeaderList(fields.Campos_Catalogo, 'Campos_Catalogo');
    const seen = new Set();
    for (const header of parts) {
      if (seen.has(header)) fail('INVALID_CATALOG', 'Campo de catálogo duplicado: ' + header, 'Campos_Catalogo');
      seen.add(header);
      const m = /^tx_(topicos|sinteticos_convencionales|fototerapia|biologicos)_(dosis|via)_([123])$/.exec(header);
      if (!m || !columnByHeader.has(header)) {
        fail('INVALID_CATALOG', 'Campos_Catalogo solo admite dosis o vía de una propuesta documentada.', 'Campos_Catalogo');
      }
      const drug = fields['tx_' + m[1] + '_farmaco_' + m[3]];
      if (!hasNonEmpty(fields, 'tx_' + m[1] + '_farmaco_' + m[3]) || drug === '') {
        fail('INVALID_CATALOG', 'Sugerencia de catálogo sin fármaco o modalidad en su línea: ' + header, 'Campos_Catalogo');
      }
      if (!hasNonEmpty(fields, header)) {
        fail('INVALID_CATALOG', 'Sugerencia de catálogo sin valor vigente en la fila: ' + header, 'Campos_Catalogo');
      }
    }
  }

  function validateTreatmentLines(fields, visit) {
    for (const family of FAMILIES) {
      for (let index = 1; index <= 3; index++) {
        const drugHeader = 'tx_' + family + '_farmaco_' + index;
        const idHeader = 'ID_Linea_' + family + '_' + index;
        const attrs = [
          'tx_' + family + '_dosis_' + index,
          'tx_' + family + '_via_' + index,
          'tx_' + family + '_posologia_' + index,
          'tx_' + family + '_pauta_otra_' + index
        ];
        if (visit === 'seguimiento') {
          attrs.push('tx_' + family + '_relacion_' + index);
          if (family === 'biologicos') attrs.push('tx_biologicos_induccion_' + index);
        }
        const hasDrug = hasNonEmpty(fields, drugHeader);
        const hasId = hasNonEmpty(fields, idHeader);
        if (hasDrug !== hasId) {
          fail('INVALID_TREATMENT', family + ' línea ' + index + ': fármaco y ID de línea deben ir juntos.');
        }
        if (!hasDrug) {
          if (attrs.some(h => hasNonEmpty(fields, h))) {
            fail('INVALID_TREATMENT', family + ' línea ' + index + ': atributos sin fármaco o modalidad.');
          }
          continue;
        }
        if (visit === 'seguimiento' && family === 'biologicos') {
          const inductionHeader = 'tx_biologicos_induccion_' + index;
          if (hasNonEmpty(fields, inductionHeader) &&
              fields['tx_biologicos_relacion_' + index] !== 'propuesto_no_validado') {
            fail('INVALID_TREATMENT', 'La inducción solo aplica a un biológico propuesto no validado.');
          }
        }
      }
    }
  }

  function validateDependencies(fields) {
    if (hasNonEmpty(fields, 'seg_efectos_adversos_detalle') &&
        fields.seguimiento_efectos_adversos !== '1') {
      fail('INVALID_DEPENDENCY', 'Detalle de efectos adversos requiere declaración positiva.');
    }
    if ((hasNonEmpty(fields, 'seguimiento_ajuste_terapeutico') ||
         hasNonEmpty(fields, 'seguimiento_motivo_cambio')) &&
        !hasNonEmpty(fields, 'seg_decision_tipo')) {
      fail('INVALID_DEPENDENCY', 'Detalle terapéutico sin decisión declarada.');
    }
    if (hasNonEmpty(fields, 'seguimiento_motivo_cambio') &&
        !['cambio_propuesto', 'suspension_documentada'].includes(fields.seg_decision_tipo)) {
      fail('INVALID_DEPENDENCY', 'Motivo de cambio sin cambio o suspensión declarada.');
    }

    const tobaccoActive = fields.desenc_tabaco === '1' || fields.comorb_tabaquismo === '1';
    const tobaccoDetail = hasNonEmpty(fields, 'tabaco_situacion') ||
      hasNonEmpty(fields, 'tabaco_cigarrillos_dia') || hasNonEmpty(fields, 'tabaco_anos_abandono');
    if (tobaccoDetail && !tobaccoActive) {
      fail('INVALID_DEPENDENCY', 'Detalle de tabaco sin consumo declarado.');
    }
    if (fields.tabaco_situacion === 'Exfumador' && hasNonEmpty(fields, 'tabaco_cigarrillos_dia')) {
      fail('INVALID_DEPENDENCY', 'Cigarrillos/día no aplica a exfumador.');
    }
    if (fields.tabaco_situacion === 'Fumador actual' && hasNonEmpty(fields, 'tabaco_anos_abandono')) {
      fail('INVALID_DEPENDENCY', 'Años de abandono no aplica a fumador actual.');
    }
    if ((hasNonEmpty(fields, 'tabaco_cigarrillos_dia') || hasNonEmpty(fields, 'tabaco_anos_abandono')) &&
        !hasNonEmpty(fields, 'tabaco_situacion')) {
      fail('INVALID_DEPENDENCY', 'Cantidad de tabaco sin situación declarada.');
    }

    const alcoholActive = fields.desenc_alcohol === '1' || fields.comorb_alcohol === '1';
    const alcoholDetail = hasNonEmpty(fields, 'alcohol_situacion') ||
      hasNonEmpty(fields, 'alcohol_bebidas_semana');
    if (alcoholDetail && !alcoholActive) {
      fail('INVALID_DEPENDENCY', 'Detalle de alcohol sin consumo declarado.');
    }
    if (fields.alcohol_situacion === 'Consumo anterior' && hasNonEmpty(fields, 'alcohol_bebidas_semana')) {
      fail('INVALID_DEPENDENCY', 'Bebidas/semana no aplica a consumo anterior.');
    }
    if (hasNonEmpty(fields, 'alcohol_bebidas_semana') && !hasNonEmpty(fields, 'alcohol_situacion')) {
      fail('INVALID_DEPENDENCY', 'Bebidas/semana sin situación declarada.');
    }
  }

  function validateFields(fields) {
    if (!isPlainObject(fields)) fail('INVALID_FIELDS', 'Los campos deben ser un objeto plano.');
    const visit = fields.Tipo_Visita;
    if (visit !== 'primera' && visit !== 'seguimiento') {
      fail('INVALID_VISIT', 'Tipo_Visita debe ser primera o seguimiento.', 'Tipo_Visita');
    }

    for (const col of columns) {
      if (col.h === 'Control_Fila') continue;
      if (!hasNonEmpty(fields, col.h)) continue;
      const value = fields[col.h];
      if (typeof value !== 'string') fail('INVALID_FIELD_TYPE', 'Valor no textual en ' + col.h, col.h);
      if (!activeByVisit[visit].get(col.h)) {
        fail('FIELD_NOT_APPLICABLE', 'Campo no aplicable a la visita ' + visit + ': ' + col.h, col.h);
      }
    }

    for (const header of requiredByVisit[visit]) {
      if (!hasNonEmpty(fields, header) || typeof fields[header] !== 'string') {
        fail('MISSING_REQUIRED_FIELD', 'Falta el campo obligatorio ' + header + '.', header);
      }
    }

    for (const col of columns) {
      if (col.h === 'Control_Fila') continue;
      if (!hasNonEmpty(fields, col.h)) continue;
      const value = fields[col.h];
      if (col.text) {
        validateTextAndCell(col, value);
      } else {
        validateDomain(col, value);
        validateTextAndCell(col, value);
      }
    }

    if (fields.Version_Esquema !== SUPPORTED_CONTRACT_VERSION) {
      fail('VERSION_MISMATCH', 'Version_Esquema no compatible.', 'Version_Esquema');
    }
    if (fields.Version_PASI !== PASI_VERSION) {
      fail('VERSION_MISMATCH', 'Version_PASI no compatible.', 'Version_PASI');
    }
    if (fields.Version_DLQI !== DLQI_VERSION) {
      fail('VERSION_MISMATCH', 'Version_DLQI no compatible.', 'Version_DLQI');
    }

    validatePairDate(fields);
    validatePasi(fields);
    validateDlqi(fields);

    const revision = Number(fields.Revision);
    if (revision === 1) {
      if (hasNonEmpty(fields, 'Sustituye_ID')) {
        fail('INVALID_REVISION', 'Sustituye_ID debe estar vacío en el alta.', 'Sustituye_ID');
      }
      if (hasNonEmpty(fields, 'Motivo_Revision')) {
        fail('INVALID_REVISION', 'Motivo_Revision debe estar vacío en el alta.', 'Motivo_Revision');
      }
      if (fields.ID_Autor_Registro !== fields.ID_Profesional) {
        fail('INVALID_REVISION', 'En revisión 1 ID_Autor_Registro debe coincidir con ID_Profesional.');
      }
      if (fields.Autor_Registro !== fields.Profesional) {
        fail('INVALID_REVISION', 'En revisión 1 Autor_Registro debe coincidir con Profesional.');
      }
    } else if (revision > 1) {
      if (!hasNonEmpty(fields, 'Sustituye_ID')) {
        fail('INVALID_REVISION', 'Falta Sustituye_ID en revisión ' + revision + '.', 'Sustituye_ID');
      }
      if (!hasNonEmpty(fields, 'Motivo_Revision')) {
        fail('INVALID_REVISION', 'Falta Motivo_Revision en revisión ' + revision + '.', 'Motivo_Revision');
      }
      if (fields.Sustituye_ID === fields.ID_Registro) {
        fail('INVALID_REVISION', 'Una revisión no puede sustituirse a sí misma.', 'Sustituye_ID');
      }
    }

    validatePrefill(fields, visit);
    validateCatalog(fields);
    validateTreatmentLines(fields, visit);
    validateDependencies(fields);
  }

  function buildAct(fields) {
    const context = {};
    for (const [prop, header] of CONTEXT_ENTRIES) {
      if (hasNonEmpty(fields, header)) context[prop] = fields[header];
    }

    const visit = context.visitType;
    const answers = {};
    if (hasNonEmpty(fields, 'Fecha_Visita')) answers.fecha_visita = fields.Fecha_Visita;

    const contextHeaders = new Set(CONTEXT_ENTRIES.map(e => e[1]));
    const metaHeaders = new Set(META_ENTRIES.map(e => e[1]));
    const lineHeaders = new Set(lineKeyToHeader.values());
    for (const col of columns) {
      const header = col.h;
      if (!hasNonEmpty(fields, header)) continue;
      if (header === 'Control_Fila' || contextHeaders.has(header) || metaHeaders.has(header) ||
          lineHeaders.has(header) || header === 'Fuente_Precarga_ID' ||
          header === 'Campos_Precargados' || header === 'Campos_Catalogo') continue;
      const variable = activeByVisit[visit].get(header);
      if (!variable || typeof variable.k !== 'string' || variable.k.startsWith('@')) {
        fail('INTERNAL_MAPPING', 'No se pudo asignar la respuesta clínica ' + header + '.', header);
      }
      answers[variable.k] = fields[header];
    }

    const meta = {};
    for (const [prop, header] of META_ENTRIES) {
      if (hasNonEmpty(fields, header)) meta[prop] = fields[header];
    }

    let lineIds = null;
    for (const [key, header] of lineKeyToHeader.entries()) {
      if (!hasNonEmpty(fields, header)) continue;
      if (!lineIds) lineIds = {};
      lineIds[key] = fields[header];
    }
    if (lineIds) meta.lineIds = lineIds;

    if (hasNonEmpty(fields, 'Fuente_Precarga_ID')) {
      meta.prefill = {
        sourceRecordId: fields.Fuente_Precarga_ID,
        fields: fields.Campos_Precargados.split('|')
      };
    }
    if (hasNonEmpty(fields, 'Campos_Catalogo')) {
      meta.catalogFields = fields.Campos_Catalogo.split('|');
    }

    return { context, answers, meta };
  }

  function actToFieldsMap(act) {
    if (!isPlainObject(act)) fail('INVALID_ACT', 'El acto debe ser un objeto plano.');
    const actKeys = Object.keys(act);
    if (actKeys.length !== 3 || !actKeys.includes('context') ||
        !actKeys.includes('answers') || !actKeys.includes('meta')) {
      fail('INVALID_ACT', 'El acto debe contener exactamente context, answers y meta.');
    }
    const { context, answers, meta } = act;
    if (!isPlainObject(context) || !isPlainObject(answers) || !isPlainObject(meta)) {
      fail('INVALID_ACT', 'context, answers y meta deben ser objetos planos.');
    }

    const fields = {};
    for (const key of Object.keys(context)) {
      if (!CONTEXT_PROPS.has(key)) fail('UNKNOWN_ACT_KEY', 'Campo de contexto desconocido: ' + key);
    }
    for (const [prop, header] of CONTEXT_ENTRIES) {
      if (!Object.prototype.hasOwnProperty.call(context, prop)) continue;
      const value = context[prop];
      if (typeof value !== 'string') fail('INVALID_ACT_TYPE', 'context.' + prop + ' debe ser texto.');
      if (value !== '') fields[header] = value;
    }

    const visit = fields.Tipo_Visita;
    if (visit !== 'primera' && visit !== 'seguimiento') {
      fail('INVALID_VISIT', 'context.visitType debe ser primera o seguimiento.');
    }

    for (const key of Object.keys(meta)) {
      if (!META_SIMPLE_PROPS.has(key) && !['lineIds', 'prefill', 'catalogFields'].includes(key)) {
        fail('UNKNOWN_ACT_KEY', 'Campo de meta desconocido: ' + key);
      }
    }
    for (const [prop, header] of META_ENTRIES) {
      if (!Object.prototype.hasOwnProperty.call(meta, prop)) continue;
      const value = meta[prop];
      if (typeof value !== 'string') fail('INVALID_ACT_TYPE', 'meta.' + prop + ' debe ser texto.');
      if (value !== '') fields[header] = value;
    }

    if (hasNonEmpty(meta, 'lineIds')) {
      if (!isPlainObject(meta.lineIds)) fail('INVALID_ACT_TYPE', 'meta.lineIds debe ser un objeto plano.');
      for (const [key, value] of Object.entries(meta.lineIds)) {
        if (!lineKeyToHeader.has(key)) fail('UNKNOWN_ACT_KEY', 'Línea desconocida en meta.lineIds: ' + key);
        if (typeof value !== 'string') fail('INVALID_ACT_TYPE', 'meta.lineIds.' + key + ' debe ser texto.');
        if (value !== '') fields[lineKeyToHeader.get(key)] = value;
      }
    }

    if (meta.prefill !== undefined && meta.prefill !== null) {
      const p = meta.prefill;
      if (!isPlainObject(p)) fail('INVALID_ACT_TYPE', 'meta.prefill debe ser un objeto plano.');
      const pKeys = Object.keys(p);
      if (pKeys.length !== 2 || !Object.prototype.hasOwnProperty.call(p, 'sourceRecordId') ||
          !Object.prototype.hasOwnProperty.call(p, 'fields') || !Array.isArray(p.fields)) {
        fail('INVALID_ACT', 'meta.prefill debe contener sourceRecordId y fields.');
      }
      if (typeof p.sourceRecordId !== 'string') fail('INVALID_ACT_TYPE', 'meta.prefill.sourceRecordId debe ser texto.');
      if (p.fields.some(x => typeof x !== 'string')) fail('INVALID_ACT_TYPE', 'meta.prefill.fields debe ser texto.');
      if (p.sourceRecordId !== '') fields.Fuente_Precarga_ID = p.sourceRecordId;
      if (p.fields.length) fields.Campos_Precargados = p.fields.join('|');
    }

    if (meta.catalogFields !== undefined) {
      if (!Array.isArray(meta.catalogFields) || meta.catalogFields.some(x => typeof x !== 'string')) {
        fail('INVALID_ACT_TYPE', 'meta.catalogFields debe ser una lista de texto.');
      }
      if (meta.catalogFields.length) fields.Campos_Catalogo = meta.catalogFields.join('|');
    }

    for (const [key, value] of Object.entries(answers)) {
      if (typeof value !== 'string') fail('INVALID_ACT_TYPE', 'answers.' + key + ' debe ser texto.');
      if (value === '') continue;
      if (key === 'fecha_visita') {
        if (hasNonEmpty(fields, 'Fecha_Visita') && fields.Fecha_Visita !== value) {
          fail('INVALID_ACT', 'answers.fecha_visita no coincide con context.visitDate.');
        }
        fields.Fecha_Visita = value;
        continue;
      }
      const header = answerKeyToHeader[visit].get(key);
      if (!header) fail('UNKNOWN_ANSWER_KEY', 'Clave de respuesta desconocida o no aplicable: ' + key);
      fields[header] = value;
    }

    return fields;
  }

  function encodeCells(fields) {
    const cells = [];
    for (let i = 0; i < 229; i++) {
      const col = columns[i];
      const value = hasNonEmpty(fields, col.h) ? fields[col.h] : '';
      let cell = '';
      if (value !== '') {
        if (col.text) {
          const max = col.maxText;
          if (value.length > max) fail('TEXT_TOO_LONG', 'Texto demasiado largo en ' + col.h, col.h);
          cell = 't:' + escapeText(value);
        } else {
          cell = value;
          if (cell.startsWith('=')) fail('FORMULA_REJECTED', 'Fórmula rechazada en ' + col.h, col.h);
          if (/[\t\r\n]/.test(cell)) fail('INVALID_DOMAIN', 'Carácter de control no admitido en ' + col.h, col.h);
        }
      }
      if (cell.length > 32767) fail('CELL_TOO_LONG', 'La celda supera 32767 en ' + col.h, col.h);
      cells.push(cell);
    }
    return cells;
  }

  async function digestText(text) {
    let digest;
    try {
      digest = await sha256(text);
    } catch (error) {
      throw new DermaExcelCodecError('HASH_FAILED', 'No se pudo calcular el control SHA-256.');
    }
    if (typeof digest !== 'string' || !/^[0-9a-f]{64}$/.test(digest)) {
      throw new DermaExcelCodecError('HASH_INVALID', 'La función sha256 inyectada devolvió un valor no válido.');
    }
    return digest;
  }

  async function encode(act) {
    try {
      const fields = actToFieldsMap(act);
      validateFields(fields);
      const cells = encodeCells(fields);
      const digest = await digestText(cells.join('\t'));
      cells.push(digest);
      return cells;
    } catch (error) {
      if (error instanceof DermaExcelCodecError) throw error;
      throw new DermaExcelCodecError('ENCODE_ERROR', 'No se pudo codificar la fila de forma segura.');
    }
  }

  async function decode(cells) {
    try {
      if (!Array.isArray(cells) || cells.length !== 230) {
        fail('INVALID_CELLS', 'Se esperaban exactamente 230 celdas de texto.');
      }
      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        if (typeof cell !== 'string') fail('INVALID_CELL_TYPE', 'Todas las celdas deben ser texto.');
        if (cell.length > 32767) fail('CELL_TOO_LONG', 'La celda supera 32767 en posición ' + (i + 1) + '.');
        if (/[\t\r\n]/.test(cell)) fail('INVALID_CELL', 'Celda con tabulador o salto sin escapar en posición ' + (i + 1) + '.');
      }
      if (!/^[0-9a-f]{64}$/.test(cells[229])) {
        fail('INVALID_CONTROL', 'Control_Fila debe ser SHA-256 hexadecimal minúsculo de 64 posiciones.');
      }
      const expected = await digestText(cells.slice(0, 229).join('\t'));
      if (cells[229] !== expected) {
        fail('CHECKSUM_MISMATCH', 'Control_Fila no coincide con el contenido de la fila.');
      }

      const fields = {};
      for (let i = 0; i < 229; i++) {
        const col = columns[i];
        const cell = cells[i];
        if (cell === '') continue;
        if (col.text) {
          if (!cell.startsWith('t:')) {
            fail('INVALID_ENCODING', 'Texto libre sin prefijo t: en ' + col.h, col.h);
          }
          const body = cell.slice(2);
          if (body === '') fail('INVALID_ENCODING', 'Texto libre vacío con prefijo t: en ' + col.h, col.h);
          const value = unescapeText(body, col.h);
          if (value === '') fail('INVALID_ENCODING', 'Texto libre vacío en ' + col.h, col.h);
          fields[col.h] = value;
        } else {
          fields[col.h] = cell;
        }
      }

      validateFields(fields);
      const canonical = encodeCells(fields);
      for (let i = 0; i < 229; i++) {
        if (canonical[i] !== cells[i]) {
          fail('NON_CANONICAL_CELL', 'La codificación de la celda no es canónica en ' + columns[i].h, columns[i].h);
        }
      }
      return buildAct(fields);
    } catch (error) {
      if (error instanceof DermaExcelCodecError) throw error;
      throw new DermaExcelCodecError('DECODE_ERROR', 'No se pudo decodificar la fila de forma segura.');
    }
  }

  function fromFields(inputFields) {
    if (!isPlainObject(inputFields)) fail('INVALID_FIELDS', 'Los campos deben ser un objeto plano.');
    const fields = {};
    for (const [header, value] of Object.entries(inputFields)) {
      const col = columnByHeader.get(header);
      if (!col) fail('UNKNOWN_FIELD', 'Campo desconocido: ' + header, header);
      if (header === 'Control_Fila') fail('CONTROL_FIELD_FORBIDDEN', 'Control_Fila no se acepta como entrada.', header);
      if (typeof value !== 'string') fail('INVALID_FIELD_TYPE', 'El campo ' + header + ' debe ser texto.', header);
      if (value !== '') fields[header] = value;
    }
    validateFields(fields);
    return buildAct(fields);
  }

  function toFields(act) {
    const fields = actToFieldsMap(act);
    validateFields(fields);
    const out = {};
    for (let i = 0; i < 229; i++) {
      const col = columns[i];
      if (hasNonEmpty(fields, col.h)) out[col.h] = fields[col.h];
    }
    return out;
  }

  return { encode, decode, fromFields, toFields };
}
