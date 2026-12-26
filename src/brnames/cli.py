"""Command line: `brnames study`, `takeoff`, `takeoffs` and `census`."""

from __future__ import annotations

import argparse
import json
import sys
from collections.abc import Sequence
from pathlib import Path

from brnames.ibge import write_census_2022
from brnames.study import run_study
from brnames.takeoff_study import run_takeoff_study, write_takeoffs

ROOT = Path(__file__).resolve().parents[2]


def main(arguments: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="brnames", description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    for name, description in (
        ("study", "which places pick up names first"),
        ("takeoff", "whether names take off with telenovelas and World Cups"),
        ("takeoffs", "the list of take-offs that the site shows, as CSV"),
        ("census", "download the names of the 2022 census again, into the data folder"),
    ):
        command = commands.add_parser(name, help=description)
        command.add_argument("--data", type=Path, default=ROOT / "data")
        command.add_argument("--output", type=Path, required=name == "takeoffs", help="file to write")
    options = parser.parse_args(arguments)

    if options.command == "census":
        write_census_2022(options.data)
        return 0
    if options.command == "takeoffs":
        sys.stdout.write(f"{write_takeoffs(options.data, options.output)} take-offs\n")
        return 0
    if options.command == "study":
        result = run_study(options.data)
    else:
        result = run_takeoff_study(options.data, ROOT / "study" / "takeoff" / "known.txt")
    text = json.dumps(result, ensure_ascii=False, indent=2) + "\n"
    if options.output:
        options.output.write_text(text, encoding="utf-8", newline="\n")
    else:
        sys.stdout.write(text)
    return 0
