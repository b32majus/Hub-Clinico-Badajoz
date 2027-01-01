"""Prueba acotada del importador. No necesita red ni modifica datos clínicos."""
import json
import tempfile
from pathlib import Path
from unittest.mock import patch
import update_bifimed_catalog as m

class Sheet:
    def __init__(self, name, headers, rows):
        self.name, self.values = name, [headers] + rows
        self.nrows = len(self.values)
    def row_values(self, index):
        return self.values[index]

class Book:
    def __init__(self, status, duplicate=False, orphan=False, bad_header=False):
        code = "000001" if duplicate else str(int(status)).zfill(6)
        row = [""] * len(m.MED)
        row[0], row[10] = code, m.STATUS[status]
        self.sheets = [Sheet("MEDICAMENTOS", ["bad"] if bad_header else m.MED, [row]),
                       Sheet("INDICACIONES CENTRALIZADOS", m.IND, [[("999999" if orphan else code), "literal", "", "", ""]])]
    def sheet_names(self):
        return [s.name for s in self.sheets]
    def sheet_by_index(self, index):
        return self.sheets[index]
    def release_resources(self):
        pass

def loader(duplicate=False, orphan=False, bad_header=False):
    return lambda path, **kwargs: Book(Path(path).stem.split("_")[1],
        duplicate=duplicate, orphan=orphan, bad_header=bad_header)

with tempfile.TemporaryDirectory() as directory:
    d = Path(directory)
    for status in m.STATUS:
        (d / f"bif_{status}.xls").write_bytes(b"fixture")
    baseline = dict.fromkeys(m.STATUS, 1)
    output = d / "catalogo.json"
    with patch.object(m.xlrd, "open_workbook", loader()):
        result = m.build(d, baseline)
        assert result["total_cn"] == 6 and result["por_cn"]["000001"]["indicaciones_centralizadas"][0][1] == "literal"
        assert "999999" not in result["por_cn"]
        m.write_atomic(result, output)
        original = output.read_bytes()
    for bad in ({"duplicate": True}, {"orphan": True}, {"bad_header": True}):
        with patch.object(m.xlrd, "open_workbook", loader(**bad)):
            try:
                m.write_atomic(m.build(d, baseline), output)
            except ValueError:
                assert output.read_bytes() == original
            else:
                raise AssertionError(bad)
    (d / "bif_666.xls").unlink()
    with patch.object(m.xlrd, "open_workbook", loader()):
        try:
            m.write_atomic(m.build(d, baseline), output)
        except ValueError:
            assert output.read_bytes() == original
        else:
            raise AssertionError("Falta situación")
print("OK: seis situaciones, CN exacto, indicación literal, duplicado, huérfano, cabecera y descarga incompleta; conserva última copia")

with tempfile.TemporaryDirectory() as directory:
    path = Path(directory) / "catalogo.json.gz"
    result["por_cn"]["000001"]["indicaciones_centralizadas"][0][1] = "  Á <> &\n  texto  "
    m.promote(result, path)
    assert m.read_copy(path) == result
    with patch.object(m, "read_copy", return_value={}):
        try:
            m.promote(result, path)
        except ValueError:
            pass
        else:
            raise AssertionError("Copia alterada aceptada")
    assert m.read_copy(path) == result
