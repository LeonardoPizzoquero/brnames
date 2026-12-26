"""Command line: `brnames study`."""

from __future__ import annotations

import argparse
import json
import sys
from collections.abc import Sequence
from pathlib import Path

from brnames.study import run_study

ROOT = Path(__file__).resolve().parents[2]


def main(arguments: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="brnames", description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    study = commands.add_parser("study", help="run the study and write its results")
    study.add_argument("--data", type=Path, default=ROOT / "data")
    study.add_argument("--output", type=Path, help="JSON file to write; without it, prints to the screen")
    options = parser.parse_args(arguments)

    text = json.dumps(run_study(options.data), ensure_ascii=False, indent=2) + "\n"
    if options.output:
        options.output.write_text(text, encoding="utf-8", newline="\n")
    else:
        sys.stdout.write(text)
    return 0
