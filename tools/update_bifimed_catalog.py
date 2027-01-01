#!/usr/bin/env python3
"""Genera una copia de consulta BIFIMED por CN. No publica ni escribe en Excel."""
import argparse
import datetime as dt
import gzip
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile


SOURCE = "https://www.sanidad.gob.es/farmacia/medicamentos.do"
LEGAL = "https://www.sanidad.gob.es/avisoLegal/"
STATUS = {"1": "Si", "2": "Sí para determinadas indicaciones/condiciones", "5": "No incluido",
          "6": "Excluido", "7": "No financiado por resolución", "666": "Estudio o sin petición financiación"}
BASELINE = dict(zip(STATUS, (20622, 1649, 2283, 706, 5788, 22237)))
MED = ["CN", "Principio activo o asociación", "Nombre del medicamento", "UH", "DH", "ECM", "SCP",
       "Visado", "Indicaciones financiadas", "Indicaciones no financiadas", "Situación de Financiación",
       "Condiciones especiales de financiación", "Fecha de alta en la financiación",
       "Fecha No Financiación/Exclusión", "Estado de Nomenclátor", "Aportación usuario", "Genérico",
       "Biosimilar", "Biológico", "Huérfano", "Sin importaciones paralelas", "Subgrupo ATC/Descripción",
       "Conjunto de referencia", "Agrupación homogénea medicamentos", "Tipo de envase", "Receta",
       "Tipo deducción RDL 8/2010", "Laboratorio ofertante al SNS", "Laboratorio titular", "Medicamento centralizado"]
IND = ["CN", "Indicacion Autorizada", "Situación expediente de financiación",
       "Resolución expediente de financiación", "Restricciones resolución"]

def download(directory):
    for status in STATUS:
        cookie = directory / ("cookie_" + status)
        common = ["curl", "--http1.1", "--retry", "2", "--retry-all-errors", "--retry-delay", "3", "--fail", "--silent", "--show-error", "--location", "--proto", "=https",
                  "--cookie", str(cookie), "--cookie-jar", str(cookie)]
        subprocess.run(common + ["--max-time", "60", "--output", os.devnull, SOURCE], check=True)
        subprocess.run(common + ["--max-time", "120", "--data", "financiado=" + status,
                                 "--output", os.devnull, SOURCE + "?metodo=buscarMedicamentos"], check=True)
        subprocess.run(common + ["--max-time", "300", "--output", str(directory / ("bif_" + status + ".xls")),
                                 SOURCE + "?metodo=descargar"], check=True)

def rows(sheet, headers):
    if sheet.nrows < 1 or sheet.row_values(0) != headers:
        raise ValueError(f"Cabecera inesperada en {sheet.name}")
    for i in range(1, sheet.nrows):
        row = sheet.row_values(i)
        if not isinstance(row[0], str) or not re.fullmatch(r"[0-9]{6}", row[0]):
            raise ValueError(f"CN inválido en {sheet.name}, fila {i+1}")
        if any(not isinstance(value, str) for value in row):
            raise ValueError(f"Tipo de dato inesperado en {sheet.name}, fila {i+1}")
        yield row

def open_workbook(path, **kwargs):
    import xlrd
    return xlrd.open_workbook(path, **kwargs)

def build(directory, baseline=BASELINE):
    by_cn, files = {}, {}
    for status, expected in STATUS.items():
        p = directory / ("bif_" + status + ".xls")
        if not p.is_file():
            raise ValueError(f"Falta situación {status}")
        book = open_workbook(p, on_demand=True)
        try:
            if book.sheet_names() != ["MEDICAMENTOS", "INDICACIONES CENTRALIZADOS"]:
                raise ValueError(f"Hojas inesperadas en situación {status}")
            local = set()
            for row in rows(book.sheet_by_index(0), MED):
                cn = row[0]
                if row[10] != expected:
                    raise ValueError(f"Situación inesperada en CN {cn}")
                if cn in by_cn:
                    raise ValueError(f"CN duplicado {cn}; no se sobrescribe")
                local.add(cn)
                by_cn[cn] = {"medicamento": row, "indicaciones_centralizadas": []}
            # Umbral de seguridad frente a descargas truncadas, no certifica completitud.
            if len(local) < max(1, int(baseline[status] * .8)):
                raise ValueError(f"Situación {status}: caída anómala; revisión manual")
            count = 0
            for row in rows(book.sheet_by_index(1), IND):
                if row[0] not in local:
                    raise ValueError(f"Indicación sin CN de su situación: {row[0]}")
                by_cn[row[0]]["indicaciones_centralizadas"].append(row)
                count += 1
            files[status] = {"cn": len(local), "indicaciones": count,
                             "sha256": hashlib.sha256(p.read_bytes()).hexdigest()}
        finally:
            book.release_resources()
    if len(by_cn) < int(sum(baseline.values()) * .95):
        raise ValueError("Caída anómala del catálogo completo; revisión manual")
    return {"schema_version": 1, "fuente": SOURCE, "aviso_legal": LEGAL,
            "edicion_fuente": None, "fecha_descarga_utc": dt.datetime.now(dt.timezone.utc).isoformat(),
            "alcance": "Copia de consulta; no acredita financiación individual ni información oficial.",
            "columnas_medicamentos": MED, "columnas_indicaciones": IND, "situaciones": files,
            "total_cn": len(by_cn), "por_cn": dict(sorted(by_cn.items()))}

def write_atomic(data, destination):
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=destination.parent,
                                     prefix=".bifimed-", delete=False) as handle:
        temp = Path(handle.name)
        try:
            json.dump(data, handle, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
            handle.write("\n")
            handle.flush()
            os.fsync(handle.fileno())
        except BaseException:
            temp.unlink(missing_ok=True)
            raise
    try:
        os.replace(temp, destination)
    finally:
        temp.unlink(missing_ok=True)

def read_copy(path):
    with gzip.open(path, "rt", encoding="utf-8") as handle:
        return json.load(handle)

def promote(data, destination):
    """Una unidad de publicación. Verificar todas las celdas antes de sustituir."""
    destination.parent.mkdir(exist_ok=True, parents=True)
    with tempfile.NamedTemporaryFile(dir=destination.parent, delete=False) as handle:
        temp = Path(handle.name)
    try:
        with gzip.open(temp, "wt", encoding="utf-8", compresslevel=6) as handle:
            json.dump(data, handle, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
        if read_copy(temp) != data:
            raise ValueError("El contenido de la copia no coincide con la fuente")
        os.replace(temp, destination)
    finally:
        temp.unlink(missing_ok=True)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--input-dir", type=Path, help="Ficheros de una descarga previa; uso técnico privado.")
    args = parser.parse_args()
    baseline = BASELINE
    compressed = args.output.name.endswith(".json.gz")
    if not compressed and args.output.suffix != ".json":
        parser.error("Destino esperado .json.gz o .json")
    previous = None
    if args.output.exists():
        previous = read_copy(args.output) if compressed else json.loads(args.output.read_text(encoding="utf-8"))
        if previous.get("schema_version") != 1 or previous.get("fuente") != SOURCE:
            raise ValueError("Versión previa no reconocida; no se sobrescribe")
        baseline = {status: previous["situaciones"][status]["cn"] for status in STATUS}
    if args.input_dir:
        # La fecha de transformación no equivale a la de recuperación en este modo.
        data = build(args.input_dir, baseline)
        data["fecha_descarga_utc"] = None
        data["fecha_transformacion_utc"] = dt.datetime.now(dt.timezone.utc).isoformat()
    else:
        with tempfile.TemporaryDirectory(prefix="bifimed-") as directory:
            directory = Path(directory)
            download(directory)
            data = build(directory, baseline)
    if previous:
        for code, old in previous["situaciones"].items():
            if data["situaciones"][code]["indicaciones"] < old["indicaciones"] * .8:
                raise ValueError("Caída de indicaciones, requiere revisión: " + code)
    (promote if compressed else write_atomic)(data, args.output)
    print(f"CN={data['total_cn']}; indicaciones={sum(v['indicaciones'] for v in data['situaciones'].values())}; {args.output}")

if __name__ == "__main__":
    main()
