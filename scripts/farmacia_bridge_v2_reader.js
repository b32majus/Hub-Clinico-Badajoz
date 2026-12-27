/* Farmacia Excel Bridge v2 raw reader. */
(function (root) {
    'use strict';

    var READER_VERSION = '1.0.0';
    var REQUIRED_SHEETS = ['01_DERMA', '03_DIGESTIVO'];
    // Los libros antiguos conservan sus dos hojas. La plantilla de continuidad
    // añade Reuma y un registro explícito de referencias de la muestra sintética.
    var REF_SHEET = 'FH_DEMO_REFERENCIAS';
    function inputSheets(book) {
        var sheets = book.SheetNames.indexOf('02_REUMA') < 0 ? REQUIRED_SHEETS : ['01_DERMA', '02_REUMA', '03_DIGESTIVO'];
        return book.SheetNames.includes('04_ONCO') ? sheets.concat('04_ONCO') : sheets;
    }

    function snapshotSheets(book) {
        var names = inputSheets(book);
        return book.SheetNames.indexOf(REF_SHEET) < 0 ? names : names.concat([REF_SHEET]);
    }

    function attachDemoReferences(model, book) {
        if (book.SheetNames.indexOf(REF_SHEET) < 0) return model;
        function invalid() {
            throw new BridgeReaderError('BRIDGE_DEMO_IDENTITY_CONFLICT', 'Las referencias de demo no coinciden con los pacientes del libro.');
        }
        var sheet = book.Sheets[REF_SHEET];
        if (!sheet || !sheet['!ref'] || model.metadata.header_column_count !== 168 || !book.SheetNames.includes('02_REUMA')) invalid();
        var range = miniDecodeRange(sheet['!ref']);
        if (range.e.c !== 3 || range.e.r > Object.keys(model.patients).length) invalid();
        var refs = model.patient_refs;
        var owners = new Map(Object.keys(refs).map(function (id) { return [refs[id], id]; }));
        var seen = new Set();
        for (var r = 0; r <= range.e.r; r++) {
            var cells = ['A','B','C','D'].map(function (letter) {
                var cell = sheet[letter + (r + 1)];
                if (!cell || cell.f || typeof cell.v !== 'string' || !cell.v.trim() || cell.v !== cell.v.trim()) invalid();
                return cell.v;
            });
            if (!r) {
                if (cells.join('|') !== 'patient_id|identifier_system|identifier_value|fh_patient_ref') invalid();
                continue;
            }
            var id = cells[0], ref = cells[3], patient = model.patients[id];
            if (!patient || seen.has(id) || !/^FH-SYN-(DER|DIG)-\d{3}$/.test(id) ||
                cells[1] !== 'urn:promueve:demo' || !/^demo-ref-[a-f0-9]{32}$/.test(ref) ||
                patient.identifiers.length !== 1 || patient.identifiers[0].identifier_system !== cells[1] ||
                patient.identifiers[0].identifier_value !== cells[2] ||
                (owners.has(ref) && owners.get(ref) !== id) || (refs[id] && refs[id] !== ref)) invalid();
            seen.add(id);
            refs[id] = ref;
            owners.set(ref, id);
        }
        if (model.events.some(function (event) {
            var row = event.rows[0].canonical_row;
            if (row.fh_act_id && (openingSheet(row) !== event.source_sheet || !row.pathology_label)) return true;
            return event.rows.some(function (item) { return item.canonical_row.demo_flag !== true; });
        })) invalid();
        var identifiers = new Map();
        Object.keys(model.patients).forEach(function (pid) {
            var ids = model.patients[pid].identifiers;
            if (!refs[pid] || ids.length !== 1 || ids[0].identifier_system !== 'urn:promueve:demo') invalid();
            var value = ids[0].identifier_value.trim().toUpperCase();
            if (!value || identifiers.has(value)) invalid();
            identifiers.set(value, pid);
        });
        model.metadata.continuity_demo = true;
        return model;
    }
    var SOURCE_TABLES = {
        '02_REUMA': 'tblBridgeReumaInput',
        '04_ONCO': 'tblBridgeOncoInput',
        '01_DERMA': 'tblBridgeDermaInput',
        '03_DIGESTIVO': 'tblBridgeDigestivoInput'
    };
    // Adenda C1 (29-10-2026): the mixed header is the V2 prefix (154 columns)
    // plus the 14 typed columns published by the Bridge 168 core. The count is
    // derived from the V2 core (+14) or from the typed core when it is loaded.
    var EA_TYPED_COLUMN_COUNT = 14;

    function BridgeReaderError(code, message, details) {
        this.name = 'FarmaciaBridgeV2ReaderError';
        this.code = code;
        this.message = '[' + code + '] ' + message;
        this.details = details || null;
        if (Error.captureStackTrace) Error.captureStackTrace(this, BridgeReaderError);
    }
    BridgeReaderError.prototype = Object.create(Error.prototype);
    BridgeReaderError.prototype.constructor = BridgeReaderError;

    function requireDependency(value, name) {
        if (!value) throw new BridgeReaderError('BRIDGE_DEPENDENCY_MISSING', name + ' no está disponible.');
        return value;
    }

    function getDependencies(options) {
        var settings = options || {};
        return {
            core: requireDependency(settings.core || root.FarmaciaExportV2Core, 'FarmaciaExportV2Core'),
            xlsx: requireDependency(settings.xlsx || root.XLSX, 'SheetJS (XLSX)'),
            // Optional: only a mixed (168-column) header needs the typed 168 core.
            typedCore: settings.typedCore || root.FarmaciaBridgeRawEaV21Core || null
        };
    }

    function hasPhysicalValue(cell) {
        return !!(cell && (cell.f || (cell.v !== undefined && cell.v !== null)));
    }

    function getRange(sheet, xlsx) {
        if (!sheet || !sheet['!ref']) return { s: { r: 0, c: 0 }, e: { r: 0, c: 0 } };
        return xlsx.utils.decode_range(sheet['!ref']);
    }

    function getHeader(sheet, xlsx) {
        var range = getRange(sheet, xlsx);
        var lastColumn = -1;
        var values = [];
        for (var column = 0; column <= range.e.c; column++) {
            var cell = sheet[xlsx.utils.encode_cell({ r: 0, c: column })];
            if (hasPhysicalValue(cell)) lastColumn = column;
            values[column] = cell && cell.v !== undefined && cell.v !== null ? cell.v : '';
        }
        return lastColumn < 0 ? [] : values.slice(0, lastColumn + 1);
    }

    function countContractHeaderSignals(workbook, core, xlsx) {
        var expected = Object.create(null);
        var legacyShared = Object.create(null);
        legacyShared[core.ROW_COLUMNS[16]] = true;
        legacyShared[core.ROW_COLUMNS[17]] = true;
        core.ROW_COLUMNS.forEach(function (name) {
            if (!legacyShared[name]) expected[name] = true;
        });
        var highest = 0;
        (workbook.SheetNames || []).forEach(function (sheetName) {
            var header = getHeader(workbook.Sheets[sheetName], xlsx);
            var matches = 0;
            header.forEach(function (value) {
                if (typeof value === 'string' && expected[value]) matches++;
            });
            if (matches > highest) highest = matches;
        });
        return highest;
    }

    function headerColumnsFor(dependencies, header) {
        var core = dependencies.core;
        if (header.length === core.ROW_COLUMNS.length) return core.ROW_COLUMNS;
        if (dependencies.typedCore && header.length === dependencies.typedCore.ROW_COLUMNS.length) {
            return dependencies.typedCore.ROW_COLUMNS;
        }
        return null;
    }

    // Mixed header count: the published typed core when it is loaded, else the
    // V2 prefix plus the 14 typed columns the Bridge publishes.
    function mixedHeaderColumnCount(dependencies) {
        if (dependencies.typedCore && Array.isArray(dependencies.typedCore.ROW_COLUMNS)) {
            return dependencies.typedCore.ROW_COLUMNS.length;
        }
        return dependencies.core.ROW_COLUMNS.length + EA_TYPED_COLUMN_COUNT;
    }

    function headerMatches(header, columns) {
        if (!Array.isArray(header) || !Array.isArray(columns) || header.length !== columns.length) return false;
        for (var index = 0; index < columns.length; index++) {
            if (header[index] !== columns[index]) return false;
        }
        return true;
    }

    // The previous header is exactly the current one without `patient_name`
    // (#1119): same names, same order. Anything else is not a previous header.
    function headerWithoutPatientName(columns) {
        var index = Array.isArray(columns) ? columns.indexOf('patient_name') : -1;
        if (index === -1) return null;
        return columns.slice(0, index).concat(columns.slice(index + 1));
    }

    /* #1119: a previous-header sheet (153 V2 / 167 mixed, without
       `patient_name`) is normalized in place before any other validation:
       `patient_name` is written back in the header and every physical row gets
       an empty cell at its position, so the rest of the reader sees the
       current format. */
    function normalizePreviousHeaderSheet(sheet, xlsx, insertIndex) {
        var range = getRange(sheet, xlsx);
        var hasRange = !!sheet['!ref'];
        for (var row = range.e.r; row >= range.s.r; row--) {
            for (var column = range.e.c; column >= insertIndex; column--) {
                var from = xlsx.utils.encode_cell({ r: row, c: column });
                var to = xlsx.utils.encode_cell({ r: row, c: column + 1 });
                if (sheet[from]) sheet[to] = sheet[from];
                else delete sheet[to];
                delete sheet[from];
            }
        }
        sheet[xlsx.utils.encode_cell({ r: 0, c: insertIndex })] = { t: 's', v: 'patient_name' };
        if (hasRange) sheet['!ref'] = xlsx.utils.encode_range({ s: range.s, e: { r: range.e.r, c: range.e.c + 1 } });
    }

    function inspectWorkbook(workbook, options) {
        var dependencies = getDependencies(options);
        var core = dependencies.core;
        var xlsx = dependencies.xlsx;
        if (!workbook || !Array.isArray(workbook.SheetNames) || !workbook.Sheets) {
            throw new BridgeReaderError('BRIDGE_INVALID_WORKBOOK', 'El workbook no tiene una estructura SheetJS válida.');
        }

        var headerSignals = countContractHeaderSignals(workbook, core, xlsx);
        // The published legacy workbook shares sheet names plus two generic
        // columns with Bridge. Any other canonical header is a Bridge signal.
        if (headerSignals === 0) return { kind: 'legacy', valid: true, errors: [] };

        var errors = [];
        var headers = Object.create(null);
        var headerColumnCount = null;
        inputSheets(workbook).forEach(function (sheetName) {
            var sheet = workbook.Sheets[sheetName];
            if (!sheet) {
                errors.push({ code: 'BRIDGE_REQUIRED_SHEET_MISSING', source_sheet: sheetName });
                headers[sheetName] = null;
                return;
            }
            headers[sheetName] = getHeader(sheet, xlsx);
        });
        // #1119: a previous header (current header without `patient_name`) is
        // normalized in place before any other check, so the rest of the reader
        // always sees the current format.
        var typedColumns = dependencies.typedCore && Array.isArray(dependencies.typedCore.ROW_COLUMNS)
            ? dependencies.typedCore.ROW_COLUMNS : null;
        var previousHeaders = [];
        var v2PreviousHeader = headerWithoutPatientName(core.ROW_COLUMNS);
        if (v2PreviousHeader) previousHeaders.push({ previous: v2PreviousHeader, columns: core.ROW_COLUMNS });
        var mixedPreviousHeader = headerWithoutPatientName(typedColumns);
        if (mixedPreviousHeader) previousHeaders.push({ previous: mixedPreviousHeader, columns: typedColumns });
        inputSheets(workbook).forEach(function (sheetName) {
            var sheet = workbook.Sheets[sheetName];
            if (!sheet || !headers[sheetName]) return;
            for (var candidateIndex = 0; candidateIndex < previousHeaders.length; candidateIndex++) {
                var candidate = previousHeaders[candidateIndex];
                if (!headerMatches(headers[sheetName], candidate.previous)) continue;
                normalizePreviousHeaderSheet(sheet, xlsx, candidate.columns.indexOf('patient_name'));
                headers[sheetName] = getHeader(sheet, xlsx);
                break;
            }
        });
        var mixedCount = mixedHeaderColumnCount(dependencies);
        inputSheets(workbook).forEach(function (sheetName) {
            var header = headers[sheetName];
            if (!header) return;
            // The typed core is mandatory as soon as one required sheet
            // declares the mixed header, even when nothing is read yet.
            if (header.length !== core.ROW_COLUMNS.length && !dependencies.typedCore
                && header.length === mixedCount) {
                requireDependency(dependencies.typedCore, 'FarmaciaBridgeRawEaV21Core');
            }
            if (headerColumnCount === null) {
                headerColumnCount = header.length;
                return;
            }
            if (header.length !== headerColumnCount) {
                errors.push({
                    code: 'BRIDGE_HEADER_COUNT_MISMATCH',
                    source_sheet: sheetName,
                    expected: headerColumnCount,
                    actual: header.length
                });
            }
        });
        if (headerColumnCount === null) headerColumnCount = core.ROW_COLUMNS.length;

        inputSheets(workbook).forEach(function (sheetName) {
            var sheet = workbook.Sheets[sheetName];
            if (!sheet) return;
            var header = headers[sheetName];
            var headerRange = getRange(sheet, xlsx);
            for (var headerColumn = 0; headerColumn <= headerRange.e.c; headerColumn++) {
                var headerCell = sheet[xlsx.utils.encode_cell({ r: 0, c: headerColumn })];
                if (headerCell && headerCell.f) {
                    errors.push({ code: 'BRIDGE_FORMULA_DETECTED', source_sheet: sheetName, physical_row_number: 1, column_number: headerColumn + 1 });
                }
            }
            var duplicates = [];
            var seen = Object.create(null);
            header.forEach(function (value) {
                if (typeof value !== 'string' || !value) return;
                if (seen[value] && duplicates.indexOf(value) === -1) duplicates.push(value);
                seen[value] = true;
            });
            if (duplicates.length) {
                errors.push({ code: 'BRIDGE_DUPLICATE_HEADER', source_sheet: sheetName, headers: duplicates });
            }
            // Both required sheets must declare the same published contract and
            // exactly the same number of columns.
            var columns = headerColumnsFor(dependencies, header);
            if (!columns) {
                errors.push({
                    code: 'BRIDGE_HEADER_COUNT_MISMATCH',
                    source_sheet: sheetName,
                    expected: core.ROW_COLUMNS.length,
                    actual: header.length
                });
                return;
            }
            for (var index = 0; index < columns.length; index++) {
                if (header[index] !== columns[index]) {
                    errors.push({
                        code: 'BRIDGE_HEADER_MISMATCH',
                        source_sheet: sheetName,
                        column_number: index + 1,
                        expected: columns[index],
                        actual: header[index]
                    });
                    break;
                }
            }
        });
        return { kind: 'bridge_v2', valid: errors.length === 0, errors: errors, headerColumnCount: headerColumnCount };
    }

    function throwErrors(errors, message) {
        var first = errors[0] || { code: 'BRIDGE_IMPORT_REJECTED' };
        throw new BridgeReaderError(first.code, message || 'Importación Bridge rechazada de forma segura.', errors);
    }

    function coreErrorContains(error, code) {
        if (!error) return false;
        if (error.code === code) return true;
        if (Array.isArray(error.details)) {
            return error.details.some(function (detail) { return coreErrorContains(detail, code); });
        }
        return false;
    }

    function hasOwn(object, key) {
        return Object.prototype.hasOwnProperty.call(object, key);
    }

    // Cell values of a typed row are canonical JSON; the reader never rewrites
    // them, it only copies them so nothing shares references with the source.
    function cloneCellValue(value) {
        if (value === null || value === undefined) return null;
        if (typeof value !== 'object') return value;
        return JSON.parse(JSON.stringify(value));
    }

    function cellJson(value) {
        if (typeof value !== 'string' || value === '') return { ok: false, value: null };
        try {
            return { ok: true, value: JSON.parse(value) };
        } catch (error) {
            return { ok: false, value: null };
        }
    }

    function declaredRowVersion(cells, versionColumn) {
        var decoded = cellJson(cells[versionColumn]);
        return decoded.ok && typeof decoded.value === 'string' ? decoded.value : null;
    }

    function hasExtraColumnValue(cells, start) {
        for (var index = start; index < cells.length; index++) {
            if (cells[index] !== undefined && cells[index] !== '') return true;
        }
        return false;
    }

    function pushV2Row(parsed, errors, tsv, sheetName, physicalRowNumber, core) {
        try {
            var canonicalRow = core.parseTsvRow(tsv);
            var validation = core.validateRow(canonicalRow);
            if (!validation.valid || core.serializeRowToTsv(canonicalRow) !== tsv) {
                errors.push({ code: 'BRIDGE_INVALID_CANONICAL_CELL', source_sheet: sheetName, physical_row_number: physicalRowNumber });
                return;
            }
            parsed.push({
                source_sheet: sheetName,
                source_table: SOURCE_TABLES[sheetName],
                physical_row_number: physicalRowNumber,
                row_version: 'v2',
                canonical_row: canonicalRow
            });
        } catch (error) {
            errors.push({
                code: coreErrorContains(error, 'INVALID_SCHEMA_VERSION') ? 'BRIDGE_UNSUPPORTED_VERSION' : 'BRIDGE_INVALID_CANONICAL_CELL',
                source_sheet: sheetName,
                physical_row_number: physicalRowNumber,
                core_code: error && error.code ? error.code : 'UNKNOWN'
            });
        }
    }

    // Extensión de transporte exclusiva de la plantilla sintética. El dominio V2 y
    // el lector de episodios conservan sus propios contratos.
    var OPEN_VERSION = '2.0.0-continuity-demo.1';
    function openingSheet(row) {
        return new Map([['Dermatología','01_DERMA'], ['Reumatología','02_REUMA'], ['Digestivo','03_DIGESTIVO'], ['Oncología','04_ONCO']]).get(row.service_label);
    }
    function serializeOpening(row, act, ref) {
        var core = root.FarmaciaExportV2Core;
        var validRole = (row.event_type === 'pharmacy_validation' && row.row_role === 'validation') ||
            (row.event_type === 'pharmacy_first_visit' && row.row_role === 'first_visit_line');
        if (!validRole || !openingSheet(row) || row.demo_flag !== true || row.row_count !== 1 || row.row_index !== 1 ||
            row.identifier_system !== 'urn:promueve:demo' || !row.identifier_value || !row.patient_id ||
            !row.pathology_label || !/^demo-act-[a-f0-9]{32}$/.test(act) || !/^demo-ref-[a-f0-9]{32}$/.test(ref) ||
            !core.validateRow(row).valid) throw new Error('BRIDGE_DEMO_OPENING_INVALID');
        var cells = core.serializeRowToTsv(row).split('\t');
        cells[core.ROW_COLUMNS.indexOf('row_schema_version')] = JSON.stringify(OPEN_VERSION);
        return cells.concat([JSON.stringify(act), JSON.stringify(ref)], Array(12).fill('')).join('\t');
    }

    function parsePhysicalRows(sheet, sheetName, dependencies, headerColumnCount, continuity) {
        var core = dependencies.core;
        var typedCore = dependencies.typedCore;
        var xlsx = dependencies.xlsx;
        var range = getRange(sheet, xlsx);
        var parsed = [];
        var errors = [];
        var expectedCount = headerColumnCount;
        var v2Header = expectedCount === core.ROW_COLUMNS.length;
        var versionColumn = core.ROW_COLUMNS.indexOf('row_schema_version');
        var sourceColumn = core.ROW_COLUMNS.indexOf('source_event_id');
        var indexColumn = core.ROW_COLUMNS.indexOf('row_index');

        for (var rowIndex = 1; rowIndex <= range.e.r; rowIndex++) {
            var cells = [];
            var rowHasValue = false;
            var rowInvalid = false;
            for (var column = 0; column <= Math.max(range.e.c, expectedCount - 1); column++) {
                var address = xlsx.utils.encode_cell({ r: rowIndex, c: column });
                var cell = sheet[address];
                if (!hasPhysicalValue(cell)) {
                    if (column < expectedCount) cells[column] = '';
                    continue;
                }
                rowHasValue = true;
                if (cell.f) {
                    errors.push({ code: 'BRIDGE_FORMULA_DETECTED', source_sheet: sheetName, physical_row_number: rowIndex + 1, column_number: column + 1 });
                    rowInvalid = true;
                    continue;
                }
                if (column >= expectedCount) {
                    errors.push({ code: 'BRIDGE_INVALID_CANONICAL_CELL', source_sheet: sheetName, physical_row_number: rowIndex + 1, column_number: column + 1 });
                    rowInvalid = true;
                    continue;
                }
                if (typeof cell.v === 'string') {
                    cells[column] = cell.v;
                } else if (typeof cell.v === 'number' || typeof cell.v === 'boolean') {
                    errors.push({ code: 'BRIDGE_CELL_COERCED', source_sheet: sheetName, physical_row_number: rowIndex + 1, column_number: column + 1, excel_type: typeof cell.v });
                    rowInvalid = true;
                } else {
                    errors.push({ code: 'BRIDGE_INVALID_CANONICAL_CELL', source_sheet: sheetName, physical_row_number: rowIndex + 1, column_number: column + 1 });
                    rowInvalid = true;
                }
            }
            if (!rowHasValue) continue;
            if (rowInvalid) continue;

            // A V2 row is always its published 154-cell prefix, also inside a
            // mixed header; a typed row keeps all 168 physical cells.
            var v2Tsv = cells.slice(0, core.ROW_COLUMNS.length).map(function (value) {
                return value === undefined ? '' : value;
            }).join('\t');
            var tsv = v2Header ? v2Tsv : cells.slice(0, expectedCount).map(function (value) {
                return value === undefined ? '' : value;
            }).join('\t');
            var physicalRowNumber = rowIndex + 1;
            if (v2Header) {
                pushV2Row(parsed, errors, v2Tsv, sheetName, physicalRowNumber, core);
                continue;
            }

            // Mixed header: the row version is only what the row declares.
            var declared = declaredRowVersion(cells, versionColumn);
            if (declared === core.ROW_SCHEMA_VERSION) {
                if (hasExtraColumnValue(cells, core.ROW_COLUMNS.length)) {
                    errors.push({ code: 'BRIDGE_V2_ROW_EXTRA_COLUMNS', source_sheet: sheetName, physical_row_number: physicalRowNumber });
                    continue;
                }
                pushV2Row(parsed, errors, v2Tsv, sheetName, physicalRowNumber, core);
                continue;
            }
            if (continuity && declared === OPEN_VERSION) {
                try {
                    var prefix = v2Tsv.split('\t');
                    prefix[versionColumn] = JSON.stringify(core.ROW_SCHEMA_VERSION);
                    var opening = core.parseTsvRow(prefix.join('\t'));
                    var act = declaredRowVersion(cells, core.ROW_COLUMNS.length);
                    var ref = declaredRowVersion(cells, core.ROW_COLUMNS.length + 1);
                    if (sheetName !== openingSheet(opening) || serializeOpening(opening, act, ref) !== tsv) throw new Error();
                    parsed.push({source_sheet: sheetName, source_table: SOURCE_TABLES[sheetName],
                        physical_row_number: physicalRowNumber, row_version: 'v2', canonical_row: opening,
                        openingRef: ref, openingActId: act});
                } catch (error) {
                    errors.push({code: 'BRIDGE_DEMO_OPENING_INVALID', source_sheet: sheetName, physical_row_number: physicalRowNumber});
                }
                continue;
            }
            if (typedCore && declared === typedCore.VERSION) {
                var sourceCell = cellJson(cells[sourceColumn]);
                var indexCell = cellJson(cells[indexColumn]);
                if (!sourceCell.ok || typeof sourceCell.value !== 'string' || !sourceCell.value
                    || !indexCell.ok || !Number.isInteger(indexCell.value)) {
                    errors.push({ code: 'BRIDGE_INVALID_CANONICAL_CELL', source_sheet: sheetName, physical_row_number: physicalRowNumber });
                    continue;
                }
                // Typed rows are parsed as a whole act later: their physical
                // cells are kept verbatim so the published core decodes them.
                parsed.push({
                    source_sheet: sheetName,
                    source_table: SOURCE_TABLES[sheetName],
                    physical_row_number: physicalRowNumber,
                    row_version: 'typed',
                    typed_tsv: tsv,
                    source_event_id: sourceCell.value,
                    row_index: indexCell.value
                });
                continue;
            }
            errors.push({
                code: 'BRIDGE_UNSUPPORTED_VERSION',
                source_sheet: sheetName,
                physical_row_number: physicalRowNumber,
                declared_version: declared
            });
        }
        return { rows: parsed, errors: errors };
    }

    function mapRowSetError(error, group) {
        var code = error.code;
        if (code === 'COMMON_IDENTITY_MISMATCH' && error.field === 'event_id') code = 'BRIDGE_EVENT_ID_CONFLICT';
        else if (code === 'DUPLICATE_ROW_ID') code = 'BRIDGE_DUPLICATE_ROW_ID';
        else if (code === 'ROW_COUNT_MISMATCH' || code === 'ROW_INDEX_SEQUENCE' || code === 'ROW_INDEX_OUT_OF_RANGE' || code === 'INVALID_ROW_INDEX' || code === 'INVALID_ROW_COUNT') code = 'BRIDGE_INCOMPLETE_EVENT';
        else if (code === 'COMMON_IDENTITY_MISMATCH') code = 'BRIDGE_INCONSISTENT_EVENT';
        return {
            code: code,
            source_event_id: group.source_event_id,
            source_sheet: group.source_sheet,
            row: error.row || null,
            field: error.field || null,
            core_code: error.code
        };
    }

    function addIdentifierIndex(index, system, value, patientId, sourceEventId) {
        if (!index[system]) index[system] = Object.create(null);
        if (!index[system][value]) index[system][value] = { patient_id: patientId, source_event_ids: [] };
        if (index[system][value].source_event_ids.indexOf(sourceEventId) === -1) {
            index[system][value].source_event_ids.push(sourceEventId);
        }
    }

    function isIdentifierAbsent(value) {
        return value === null || value === '';
    }

    function checkGroupEventIds(rows, group, errors, eventIdToSource) {
        var eventIds = [];
        rows.forEach(function (row) {
            if (eventIds.indexOf(row.event_id) === -1) eventIds.push(row.event_id);
        });
        if (eventIds.length > 1) {
            errors.push({ code: 'BRIDGE_EVENT_ID_CONFLICT', source_event_id: group.source_event_id, source_sheet: group.source_sheet });
        }
        if (eventIds.length === 1) {
            var eventId = eventIds[0];
            if (eventIdToSource[eventId] && eventIdToSource[eventId] !== group.source_event_id) {
                errors.push({ code: 'BRIDGE_DUPLICATE_SOURCE_EVENT', event_id: eventId, source_event_ids: [eventIdToSource[eventId], group.source_event_id] });
            } else {
                eventIdToSource[eventId] = group.source_event_id;
            }
        }
    }

    // A typed act is decoded as a whole: row_count, row_index and the declared
    // manifest are only verifiable over the complete set.
    function parseTypedGroup(group, typedCore, errors) {
        var entries = group.entries.slice().sort(function (left, right) {
            return left.row_index - right.row_index;
        });
        var tsv = entries.map(function (entry) { return entry.typed_tsv; }).join('\n');
        try {
            var rows = typedCore.parseTsvRows(tsv);
            var validation = typedCore.validateRowSet(rows);
            if (!validation.valid) {
                errors.push({ code: 'BRIDGE_INVALID_TYPED_EVENT', source_event_id: group.source_event_id, source_sheet: group.source_sheet });
                return null;
            }
            for (var index = 0; index < rows.length; index++) {
                if (!typedCore.validateRow(rows[index]).valid) {
                    errors.push({ code: 'BRIDGE_INVALID_CANONICAL_CELL', source_sheet: group.source_sheet, physical_row_number: entries[index].physical_row_number });
                    return null;
                }
            }
            typedCore.decodeFollowupRows(rows);
            return { rows: rows, entries: entries };
        } catch (error) {
            errors.push({
                code: 'BRIDGE_INVALID_TYPED_EVENT',
                source_event_id: group.source_event_id,
                source_sheet: group.source_sheet,
                core_code: error && error.code ? error.code : 'UNKNOWN'
            });
            return null;
        }
    }

    // The old path only sees what a typed follow-up act declares explicitly:
    // the V2 prefix of its own act and line rows, never its EA rows.
    function projectLegacyRow(row, core) {
        var projected = {};
        core.ROW_COLUMNS.forEach(function (column) {
            projected[column] = hasOwn(row, column) ? cloneCellValue(row[column]) : null;
        });
        return projected;
    }

    function buildReadModel(entries, metadata, core, typedCore) {
        var groups = Object.create(null);
        var groupOrder = [];
        var errors = [];
        entries.forEach(function (entry) {
            var version = entry.row_version === 'typed' ? 'typed' : 'v2';
            var sourceEventId = version === 'typed' ? entry.source_event_id : entry.canonical_row.source_event_id;
            if (!groups[sourceEventId]) {
                groups[sourceEventId] = {
                    source_event_id: sourceEventId,
                    source_sheet: entry.source_sheet,
                    source_table: entry.source_table,
                    version: version,
                    mixed: false,
                    entries: []
                };
                groupOrder.push(sourceEventId);
            } else if (groups[sourceEventId].source_sheet !== entry.source_sheet) {
                errors.push({ code: 'BRIDGE_SOURCE_EVENT_CONFLICT', source_event_id: sourceEventId, source_sheets: [groups[sourceEventId].source_sheet, entry.source_sheet] });
            }
            var group = groups[sourceEventId];
            // One act, one version: the whole group is rejected otherwise.
            if (group.version !== version && !group.mixed) {
                group.mixed = true;
                errors.push({ code: 'BRIDGE_MIXED_EVENT_VERSION', source_event_id: sourceEventId, source_sheet: entry.source_sheet });
            }
            group.entries.push(entry);
        });

        var typedGroups = Object.create(null);
        var eventIdToSource = Object.create(null);
        groupOrder.forEach(function (sourceEventId) {
            var group = groups[sourceEventId];
            if (group.mixed) return;
            if (group.version === 'typed') {
                var typed = parseTypedGroup(group, typedCore, errors);
                if (typed) {
                    typedGroups[sourceEventId] = typed;
                    checkGroupEventIds(typed.rows, group, errors, eventIdToSource);
                }
                return;
            }
            group.entries.sort(function (left, right) { return left.canonical_row.row_index - right.canonical_row.row_index; });
            var rows = group.entries.map(function (entry) { return entry.canonical_row; });
            var validation = core.validateRowSet(rows);
            if (!validation.valid) {
                validation.errors.forEach(function (error) { errors.push(mapRowSetError(error, group)); });
            }
            checkGroupEventIds(rows, group, errors, eventIdToSource);
        });
        if (errors.length) throwErrors(errors);

        var model = {
            read_model_version: READER_VERSION,
            metadata: metadata,
            patients: Object.create(null),
            identifiers: [],
            events: [],
            typed_rows: [],
            patient_refs: Object.create(null),
            indexes: { by_patient_id: Object.create(null), by_identifier: Object.create(null) },
            source_errors: [],
            warnings: [],
            excluded_events: []
        };
        var identifierOwners = Object.create(null);
        var patientIdentifiers = Object.create(null);
        var patientRefsByPatient = Object.create(null);
        var openingActs = new Set();
        var patientsByRef = Object.create(null);

        // Declared identity of a mixed row, never inferred from CIP or patient_id.
        function registerPatientRef(patientId, patientRef) {
            var previousRef = patientRefsByPatient[patientId];
            if (previousRef !== undefined && previousRef !== patientRef) {
                errors.push({ code: 'BRIDGE_PATIENT_REF_CONFLICT', patient_id: patientId, fh_patient_refs: [previousRef, patientRef] });
                return;
            }
            var previousPatient = patientsByRef[patientRef];
            if (previousPatient !== undefined && previousPatient !== patientId) {
                errors.push({ code: 'BRIDGE_PATIENT_REF_CONFLICT', fh_patient_ref: patientRef, patient_ids: [previousPatient, patientId] });
                return;
            }
            patientRefsByPatient[patientId] = patientRef;
            patientsByRef[patientRef] = patientId;
            model.patient_refs[patientId] = patientRef;
        }

        groupOrder.forEach(function (sourceEventId) {
            var group = groups[sourceEventId];
            var typed = typedGroups[sourceEventId] || null;
            var groupRows = typed ? typed.rows : group.entries.map(function (entry) { return entry.canonical_row; });
            var groupEntries = typed ? typed.entries : group.entries;
            var first = groupRows[0];
            var traceRows = typed ? groupRows.reduce(function (accumulator, row, index) {
                if (row.row_role !== 'followup_act' && row.row_role !== 'followup_line') return accumulator;
                accumulator.push({
                    source_sheet: group.source_sheet,
                    source_table: group.source_table,
                    physical_row_number: groupEntries[index].physical_row_number,
                    canonical_row: projectLegacyRow(row, core)
                });
                return accumulator;
            }, []) : group.entries.map(function (entry) {
                return {
                    source_sheet: entry.source_sheet,
                    source_table: entry.source_table,
                    physical_row_number: entry.physical_row_number,
                    canonical_row: entry.canonical_row
                };
            });
            // Trabajar sobre la proyección. El XLSX y su instantánea permanecen intactos.
            traceRows.forEach(function (item) {
                var raw = item.canonical_row.proms_json;
                // La plantilla 168 contiene también celdas vacías de demostración
                // con measurements vacío. Los casos técnicos históricos quedan intactos.
                if (metadata.header_column_count !== 168 || raw == null) return;
                if (Array.isArray(raw.measurements) && !raw.measurements.length && Object.keys(raw).length === 1) return;
                var records = Array.isArray(raw) ? raw : [null];
                var valid = records.filter(function (p) {
                    var issue = core.promIssue(p);
                    if (!issue && records.some(function (q) { return q && q !== p && q.instrument === p.instrument; })) issue = 'Instrumento repetido';
                    if (!issue) return true;
                    model.warnings.push({
                        code: 'INVALID_PROM', source_sheet: item.source_sheet, physical_row_number: item.physical_row_number,
                        instrument: p && ['EVA_DOLOR','EVA_PRURITO','EVA_GLOBAL','DLQI','RAPID3'].includes(p.instrument) ? p.instrument : 'PROM',
                        reason: issue
                    });
                    return false;
                });
                if (valid.length !== records.length) {
                    item.canonical_row = Object.assign({}, item.canonical_row, { proms_json: valid.length ? valid : null });
                }
            });
            var eventRecord = {
                source_event_id: sourceEventId,
                event_id: first.event_id,
                event_type: first.event_type,
                patient_id: first.patient_id,
                source_sheet: group.source_sheet,
                source_table: group.source_table,
                physical_row_numbers: groupEntries.map(function (entry) { return entry.physical_row_number; }),
                rows: traceRows
            };
            if (groupRows.some(function (row) { return row.bridge_status === 'ERROR'; })) {
                groupRows.forEach(function (row, index) {
                    if (row.bridge_status !== 'ERROR') return;
                    model.source_errors.push({
                        source_event_id: row.source_event_id,
                        event_id: row.event_id,
                        row_id: row.row_id,
                        source_sheet: groupEntries[index].source_sheet,
                        source_table: groupEntries[index].source_table,
                        physical_row_number: groupEntries[index].physical_row_number,
                        bridge_error_code: row.bridge_error_code,
                        bridge_error_detail: row.bridge_error_detail
                    });
                });
                eventRecord.exclusion_code = 'BRIDGE_EVENT_STATUS_ERROR';
                model.excluded_events.push(eventRecord);
                return;
            }

            var system = first.identifier_system;
            var value = first.identifier_value;
            var patientId = first.patient_id;
            var systemAbsent = isIdentifierAbsent(system);
            var valueAbsent = isIdentifierAbsent(value);
            if (systemAbsent !== valueAbsent) {
                model.warnings.push({ code: 'IDENTIFIER_PAIR_INCOMPLETE', source_event_id: sourceEventId, patient_id: patientId });
            }
            if (!systemAbsent && !valueAbsent) {
                var pairKey = JSON.stringify([system, value]);
                if (identifierOwners[pairKey] && identifierOwners[pairKey] !== patientId) {
                    errors.push({ code: 'IDENTIFIER_MAPPING_CONFLICT', identifier_system: system, identifier_value: value, patient_ids: [identifierOwners[pairKey], patientId] });
                } else {
                    identifierOwners[pairKey] = patientId;
                }
                if (patientIdentifiers[patientId] && patientIdentifiers[patientId] !== pairKey) {
                    errors.push({ code: 'PATIENT_IDENTITY_CONFLICT', patient_id: patientId });
                } else {
                    patientIdentifiers[patientId] = pairKey;
                }
            }

            if (!model.patients[patientId]) {
                model.patients[patientId] = { patient_id: patientId, identifiers: [], source_event_ids: [] };
                model.indexes.by_patient_id[patientId] = [];
            }
            if (!systemAbsent && !valueAbsent && !model.patients[patientId].identifiers.some(function (identifier) {
                return identifier.identifier_system === system && identifier.identifier_value === value;
            })) {
                var identifier = { identifier_system: system, identifier_value: value };
                model.patients[patientId].identifiers.push(identifier);
                model.identifiers.push({ identifier_system: system, identifier_value: value, patient_id: patientId });
            }
            model.patients[patientId].source_event_ids.push(sourceEventId);
            model.indexes.by_patient_id[patientId].push(sourceEventId);
            if (!systemAbsent && !valueAbsent) addIdentifierIndex(model.indexes.by_identifier, system, value, patientId, sourceEventId);
            var entry = groupEntries[0];
            if (entry.openingRef) {
                registerPatientRef(patientId, entry.openingRef);
                if (openingActs.has(entry.openingActId)) errors.push({code:'BRIDGE_DUPLICATE_OPENING_ACT'});
                openingActs.add(entry.openingActId);
            }
            model.events.push(eventRecord);
            if (typed) {
                registerPatientRef(patientId, first.fh_patient_ref);
                groupRows.forEach(function (row) {
                    var copy = cloneCellValue(row);
                    if (row.row_role === 'followup_act') {
                        var act = traceRows.find(function (item) { return item.canonical_row.row_role === 'followup_act'; });
                        if (act) copy.proms_json = cloneCellValue(act.canonical_row.proms_json);
                    }
                    model.typed_rows.push(copy);
                });
            }
        });
        if (errors.length) throwErrors(errors);

        // Señala para revisión posibles seguimientos repetidos (misma fecha y
        // línea en el mismo paciente). Nunca los une ni los rechaza: dos
        // visitas reales del mismo día deben poder documentarse por separado.
        var seenFollowups = new Map();
        model.events.forEach(function (event) {
            if (event.event_type !== 'pharmacy_followup') return;
            var rows = event.rows.map(function (item) { return item.canonical_row; });
            var act = rows.find(function (r) { return r.row_role === 'followup_act'; });
            var lines = rows.filter(function (r) { return r.row_role === 'followup_line' && r.line_id; })
                .map(function (r) { return r.line_id; }).sort();
            if (!act || !act.visit_date || !lines.length) return;
            var key = JSON.stringify([event.patient_id, event.source_sheet, act.visit_date, lines]);
            var first = seenFollowups.get(key);
            if (!first) seenFollowups.set(key, event.source_event_id);
            else model.warnings.push({
                code: 'POSSIBLE_DUPLICATE_FOLLOWUP', patient_id: event.patient_id,
                source_event_ids: [first, event.source_event_id],
                visit_date: act.visit_date, source_sheet: event.source_sheet
            });
        });

        metadata.row_count = entries.length;
        metadata.event_count = model.events.length;
        metadata.patient_count = Object.keys(model.patients).length;
        metadata.excluded_event_count = model.excluded_events.length;
        return model;
    }

    /* Cabecera distinta de la de esta versión (p. ej. un libro anterior a #1097):
       mensaje claro para quien carga el libro; el rechazo sigue siendo completo. */
    function headerMismatchMessage(errors, validCounts) {
        var count = null;
        var any = false;
        (errors || []).forEach(function (error) {
            if (error && error.code === 'BRIDGE_HEADER_COUNT_MISMATCH' && count === null && validCounts.indexOf(error.expected) !== -1) count = error;
            if (error && (error.code === 'BRIDGE_HEADER_MISMATCH' || error.code === 'BRIDGE_HEADER_COUNT_MISMATCH')) any = true;
        });
        if (!any) return '';
        var detail = count ? ' (el libro tiene ' + count.actual + ' columnas; esta versión espera ' + count.expected + ')' : '';
        return 'La cabecera del libro no coincide con la plantilla de esta versión de Nexus' + detail +
            '. Si es un libro de una versión anterior, copia sus filas en la plantilla nueva del libro de Farmacia y vuelve a cargarlo.';
    }

    function readWorkbook(workbook, options) {
        var settings = options || {};
        var dependencies = getDependencies(settings);
        var inspection = inspectWorkbook(workbook, settings);
        if (inspection.kind === 'legacy') return null;
        if (!inspection.valid) throwErrors(inspection.errors, headerMismatchMessage(inspection.errors, [dependencies.core.ROW_COLUMNS.length, mixedHeaderColumnCount(dependencies)]) || 'La estructura Bridge está incompleta o alterada.');

        var entries = [];
        var errors = [];
        var sheetMetadata = [];
        inputSheets(workbook).forEach(function (sheetName) {
            var result = parsePhysicalRows(workbook.Sheets[sheetName], sheetName, dependencies, inspection.headerColumnCount, workbook.SheetNames.indexOf(REF_SHEET) >= 0);
            entries = entries.concat(result.rows);
            errors = errors.concat(result.errors);
            sheetMetadata.push({
                source_sheet: sheetName,
                source_table: SOURCE_TABLES[sheetName],
                physical_data_row_count: result.rows.length
            });
        });
        if (errors.length) throwErrors(errors);

        return attachDemoReferences(buildReadModel(entries, {
            format: 'farmacia_bridge_v2_raw',
            reader_version: READER_VERSION,
            header_column_count: inspection.headerColumnCount,
            file_name: settings.fileName || '',
            imported_at: settings.importedAt || new Date().toISOString(),
            event_schema_version: dependencies.core.EVENT_SCHEMA_VERSION,
            row_schema_version: dependencies.core.ROW_SCHEMA_VERSION,
            sheet_names: (workbook.SheetNames || []).slice(),
            sheets: sheetMetadata
        }, dependencies.core, dependencies.typedCore), workbook);
    }

    /* #1139: copia de texto plano del libro para compartirlo entre las
       páginas de Farmacia de la pestaña. Solo las hojas del libro, celdas como
       texto, sin celdas vacías al final de cada fila. */
    var SNAPSHOT_VERSION = 'farmacia_libro_sesion_v1';

    function miniDecodeCell(address) {
        var column = 0;
        var row = 0;
        for (var index = 0; index < address.length; index++) {
            var code = address.charCodeAt(index);
            if (code >= 65 && code <= 90) column = column * 26 + (code - 64);
            else if (code >= 97 && code <= 122) column = column * 26 + (code - 96);
            else if (code >= 48 && code <= 57) row = row * 10 + (code - 48);
        }
        return { r: row - 1, c: column - 1 };
    }

    function miniDecodeRange(reference) {
        var range = { s: { r: 0, c: 0 }, e: { r: 0, c: 0 } };
        if (!reference || typeof reference !== 'string') return range;
        var parts = reference.split(':');
        range.s = miniDecodeCell(parts[0]);
        range.e = parts.length > 1 ? miniDecodeCell(parts[1]) : range.s;
        return range;
    }

    function miniEncodeColumn(column) {
        var name = '';
        var value = column;
        while (value >= 0) {
            name = String.fromCharCode((value % 26) + 65) + name;
            value = Math.floor(value / 26) - 1;
        }
        return name;
    }

    function miniEncodeCell(address) {
        return miniEncodeColumn(address.c) + (address.r + 1);
    }

    function miniEncodeRange(range) {
        var start = miniEncodeCell(range.s);
        var end = miniEncodeCell(range.e);
        return start === end ? start : start + ':' + end;
    }

    // Lo único que usa el lector de SheetJS; reconstruir la copia no depende
    // de que window.XLSX esté cargado.
    var MINI_XLSX = {
        utils: {
            decode_range: miniDecodeRange,
            encode_cell: miniEncodeCell,
            encode_range: miniEncodeRange
        }
    };

    function snapshotWorkbook(workbook) {
        if (!workbook || !Array.isArray(workbook.SheetNames) || !workbook.Sheets) {
            throw new BridgeReaderError('BRIDGE_INVALID_WORKBOOK', 'El workbook no tiene una estructura SheetJS válida.');
        }
        var sheets = {};
        snapshotSheets(workbook).forEach(function (sheetName) {
            var sheet = workbook.Sheets[sheetName];
            if (!sheet) {
                throw new BridgeReaderError('BRIDGE_REQUIRED_SHEET_MISSING', 'Falta la hoja ' + sheetName + '.', { source_sheet: sheetName });
            }
            var range = miniDecodeRange(sheet['!ref']);
            var rows = [];
            for (var rowIndex = 0; rowIndex <= range.e.r; rowIndex++) {
                var row = [];
                for (var column = 0; column <= range.e.c; column++) {
                    var cell = sheet[miniEncodeCell({ r: rowIndex, c: column })];
                    if (!cell || cell.v === undefined || cell.v === null) {
                        row.push('');
                        continue;
                    }
                    if (typeof cell.v !== 'string') {
                        throw new BridgeReaderError('BRIDGE_CELL_COERCED', 'La copia del libro solo admite celdas de texto.', {
                            source_sheet: sheetName,
                            physical_row_number: rowIndex + 1,
                            column_number: column + 1,
                            excel_type: typeof cell.v
                        });
                    }
                    row.push(cell.v);
                }
                while (row.length && row[row.length - 1] === '') row.pop();
                rows.push(row);
            }
            sheets[sheetName] = rows;
        });
        return {
            version: SNAPSHOT_VERSION,
            sheet_names: workbook.SheetNames.slice(),
            sheets: sheets
        };
    }

    function readSnapshot(snapshot, options) {
        if (!snapshot || typeof snapshot !== 'object' || snapshot.version !== SNAPSHOT_VERSION
            || !snapshot.sheets || typeof snapshot.sheets !== 'object') {
            throw new BridgeReaderError('BRIDGE_INVALID_SNAPSHOT', 'La copia del libro no tiene la forma esperada.');
        }
        var sheetNames = Array.isArray(snapshot.sheet_names) ? snapshot.sheet_names.slice() : REQUIRED_SHEETS.slice();
        var workbook = { SheetNames: sheetNames, Sheets: {} };
        snapshotSheets(workbook).forEach(function (sheetName) {
            var rows = snapshot.sheets[sheetName];
            if (!Array.isArray(rows) || rows.length === 0) {
                throw new BridgeReaderError('BRIDGE_INVALID_SNAPSHOT', 'La copia del libro no trae la hoja ' + sheetName + '.', { source_sheet: sheetName });
            }
            var sheet = {};
            var width = 0;
            rows.forEach(function (row, rowIndex) {
                if (!Array.isArray(row)) {
                    throw new BridgeReaderError('BRIDGE_INVALID_SNAPSHOT', 'La copia del libro no trae filas de celdas.', { source_sheet: sheetName, physical_row_number: rowIndex + 1 });
                }
                if (row.length > width) width = row.length;
                row.forEach(function (value, column) {
                    if (typeof value !== 'string') {
                        throw new BridgeReaderError('BRIDGE_INVALID_SNAPSHOT', 'La copia del libro solo admite celdas de texto.', { source_sheet: sheetName, physical_row_number: rowIndex + 1, column_number: column + 1 });
                    }
                    if (value === '') return;
                    sheet[miniEncodeCell({ r: rowIndex, c: column })] = { t: 's', v: value };
                });
            });
            sheet['!ref'] = miniEncodeRange({ s: { r: 0, c: 0 }, e: { r: rows.length - 1, c: Math.max(width - 1, 0) } });
            workbook.Sheets[sheetName] = sheet;
        });
        // Hojas no requeridas: presentes como hojas vacías, sin !ref.
        sheetNames.forEach(function (sheetName) {
            if (workbook.Sheets[sheetName]) return;
            workbook.Sheets[sheetName] = {};
        });
        return readWorkbook(workbook, Object.assign({}, options || {}, { xlsx: MINI_XLSX }));
    }

    root.FarmaciaBridgeV2Reader = Object.freeze({
        READER_VERSION: READER_VERSION,
        REQUIRED_SHEETS: Object.freeze(REQUIRED_SHEETS.slice()),
        BridgeReaderError: BridgeReaderError,
        inspectWorkbook: inspectWorkbook,
        openingSheet: openingSheet,
        serializeOpening: serializeOpening,
        readWorkbook: readWorkbook,
        snapshotWorkbook: snapshotWorkbook,
        readSnapshot: readSnapshot
    });
})(typeof window !== 'undefined' ? window : globalThis);
