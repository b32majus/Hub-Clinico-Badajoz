#!/usr/bin/env python3
"""Generate the single 168-column FH demo workbook."""

from __future__ import annotations

import argparse
import os
import json
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.table import Table, TableStyleInfo


ROOT = Path(__file__).resolve().parents[1]
SCHEMA_PATH = ROOT / "schemas" / "farmacia_export_row_v2.schema.json"
DEFAULT_OUTPUT = ROOT / "templates" / "PROMueve_FH_Continuidad_DEMO.xlsx"

OPERATIONAL_SHEETS = (
    ("01_DERMA", "tblBridgeDermaInput"),
    ("03_DIGESTIVO", "tblBridgeDigestivoInput"),
)
TECHNICAL_SHEETS = (
    "PATIENTS",
    "REQUESTS",
    "VALIDATIONS",
    "TREATMENTS",
    "TREATMENT_LINES",
    "TREATMENT_MOVEMENTS",
    "VISITS",
    "VISIT_LINES",
    "OBSERVATIONS",
    "PROMS",
    "ADVERSE_EVENTS",
    "CAUSALITY",
    "RENEWAL_CYCLES",
    "RENEWAL_TASKS",
    "AUDIT_EVENTS",
    "IMPORT_ERRORS",
)


def load_columns() -> list[str]:
    schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
    columns = schema.get("x-column-order")
    if not isinstance(columns, list) or len(columns) != 154:
        raise ValueError("x-column-order must contain exactly 154 columns")
    if any(not isinstance(name, str) or not name for name in columns):
        raise ValueError("x-column-order must contain non-empty string names")
    if len(set(columns)) != 154:
        raise ValueError("x-column-order must contain 154 unique names")
    return columns


def build_workbook(output: Path) -> Path:
    """Historical prefix for regression tests only."""

    columns = load_columns()
    workbook = Workbook()
    workbook.remove(workbook.active)
    workbook.creator = "PROMueve"
    workbook.title = "PROMueve FH Cáceres Excel Bridge DEMO"
    workbook.subject = "Excel Bridge V4 workbook container"
    workbook.description = "Synthetic/demo workbook container; no real patient data."

    table_style = TableStyleInfo(
        name="TableStyleMedium2",
        showFirstColumn=False,
        showLastColumn=False,
        showRowStripes=True,
        showColumnStripes=False,
    )
    header_fill = PatternFill(fill_type="solid", fgColor="1F4E78")
    header_font = Font(color="FFFFFF", bold=True)

    for sheet_name, table_name in OPERATIONAL_SHEETS:
        worksheet = workbook.create_sheet(sheet_name)
        worksheet.freeze_panes = "A2"
        worksheet.sheet_view.showGridLines = False
        for index, name in enumerate(columns, start=1):
            header = worksheet.cell(row=1, column=index, value=name)
            header.fill = header_fill
            header.font = header_font
            header.alignment = Alignment(horizontal="center", vertical="center")
            placeholder = worksheet.cell(row=2, column=index)
            placeholder.number_format = "@"
            column_letter = placeholder.column_letter
            worksheet.column_dimensions[column_letter].number_format = "@"
            worksheet.column_dimensions[column_letter].width = max(12, min(28, len(name) + 2))
        worksheet.row_dimensions[1].height = 30
        table = Table(displayName=table_name, ref="A1:EX2")
        table.tableStyleInfo = table_style
        worksheet.add_table(table)

    for sheet_name in TECHNICAL_SHEETS:
        worksheet = workbook.create_sheet(sheet_name)
        worksheet.sheet_state = "hidden"

    output = Path(output)
    output.parent.mkdir(parents=True, exist_ok=True)
    workbook.save(output)
    return output


def build_continuity_demo(output: Path) -> Path:
    """One input workbook for all FH journeys. Only synthetic records."""
    from openpyxl.utils import get_column_letter
    data = json.loads((ROOT / "tools/fixtures/farmacia_continuidad_demo.json").read_text(encoding="utf-8"))
    columns = load_columns() + [
        "fh_act_id", "fh_patient_ref", "ea_present", "ea_episode_id", "ea_observation_id",
        "ea_related_episode_id", "ea_basis_observation_id", "ea_medication_ref",
        "ea_evaluation_id", "ea_evaluation_method", "ea_record_status", "ea_evaluation_status",
        "ea_payload_codec", "ea_payload_json"
    ]
    book = Workbook()
    book.remove(book.active)
    book.properties.title = "PROMueve · Farmacia · Demo sintética"
    for name, service in (("01_DERMA","Derma"), ("02_REUMA","Reuma"), ("03_DIGESTIVO","Digestivo"), ("04_ONCO","Onco")):
        sheet = book.create_sheet(name)
        sheet.freeze_panes = "A2"
        sheet.sheet_view.showGridLines = False
        sheet.append(columns)
        for row in data.get(name, []):
            if row.get("demo_flag") != "TRUE" or set(row).difference(columns):
                raise ValueError("Registro de muestra incompatible")
            sheet.append([row.get(key) for key in columns])
        for i in range(1,len(columns)+1):
            dim = sheet.column_dimensions[get_column_letter(i)]
            dim.number_format = "@"
            dim.width = max(15,min(32,len(columns[i-1])+2))
        for row in sheet.iter_rows(min_row=2, max_row=max(sheet.max_row,2)):
            for cell in row:
                cell.number_format = "@"
        table = Table(displayName="tblBridge" + service + "Input", ref=sheet.dimensions)
        table.tableStyleInfo = TableStyleInfo(name="TableStyleMedium2", showRowStripes=True)
        sheet.add_table(table)
    for name in (*TECHNICAL_SHEETS, "FH_DEMO_REFERENCIAS", "05_CATALOGOS", "99_CONFIG_EXPORT_MAP", "DICCIONARIO_FH"):
        sheet = book.create_sheet(name)
        sheet.sheet_state = "hidden"
        for row in data.get(name, []):
            sheet.append(row)
        if name == "DICCIONARIO_FH":
            sheet.column_dimensions["A"].width = 38
            sheet.column_dimensions["B"].width = 90
    output.parent.mkdir(exist_ok=True, parents=True)
    book.save(output)
    return output


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument("--continuity-demo", action="store_true", help="Generate the four-service demo workbook (default)")
    args = parser.parse_args()
    output = build_continuity_demo(args.output)
    print(output)


if __name__ == "__main__":
    main()
