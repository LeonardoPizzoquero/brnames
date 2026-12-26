"""Counts of people by first name, place and decade of birth."""

from __future__ import annotations

import csv
import gzip
import io
from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from numpy.typing import NDArray

Floats = NDArray[np.float64]

# Decades of birth in the 2010 census, which the study uses, and in the 2022 census, which the site shows.
DECADES = ("before_1930", "1930s", "1940s", "1950s", "1960s", "1970s", "1980s", "1990s", "2000s")
DECADES_2022 = ("before_1940", "1940s", "1950s", "1960s", "1970s", "1980s", "1990s", "2000s", "2010s", "2020s")

# IBGE codes, in the order of the arrays.
STATES = {
    11: "RO", 12: "AC", 13: "AM", 14: "RR", 15: "PA", 16: "AP", 17: "TO", 21: "MA", 22: "PI",
    23: "CE", 24: "RN", 25: "PB", 26: "PE", 27: "AL", 28: "SE", 29: "BA", 31: "MG", 32: "ES",
    33: "RJ", 35: "SP", 41: "PR", 42: "SC", 43: "RS", 50: "MS", 51: "MT", 52: "GO", 53: "DF",
}  # fmt: skip


@dataclass(frozen=True)
class NameTable:
    """`counts[name, place, decade]`: people alive in the year of the census, by where they lived then.

    A zero means "none, or too few to publish": IBGE hides small counts.
    """

    names: tuple[str, ...]
    places: tuple[str, ...]
    counts: Floats
    decades: tuple[str, ...] = DECADES

    def __post_init__(self) -> None:
        expected = (len(self.names), len(self.places), len(self.decades))
        if self.counts.shape != expected:
            raise ValueError(f"counts have shape {self.counts.shape}, expected {expected}")

    def select(self, names: Sequence[str]) -> NameTable:
        """The same table with only these names, in this order."""
        position = {name: i for i, name in enumerate(self.names)}
        missing = [name for name in names if name not in position]
        if missing:
            raise KeyError(f"names not in the table: {', '.join(missing[:5])}")
        return NameTable(tuple(names), self.places, self.counts[[position[name] for name in names]], self.decades)

    def save(self, path: Path) -> None:
        """Writes one row per name and place that has people. The same table gives the same bytes."""
        text = io.StringIO()
        writer = csv.writer(text, lineterminator="\n")
        writer.writerow(["name", "place", *self.decades])
        for i, name in enumerate(self.names):
            for j, place in enumerate(self.places):
                row = self.counts[i, j].astype(int).tolist()
                if any(row):
                    writer.writerow([name, place, *row])
        with path.open("wb") as raw, gzip.GzipFile("", "wb", fileobj=raw, mtime=0) as packed:
            packed.write(text.getvalue().encode())

    @classmethod
    def load(cls, path: Path, places: Sequence[str] | None = None) -> NameTable:
        with gzip.open(path, "rt", encoding="utf-8", newline="") as file:
            header, *rows = csv.reader(file)
        names = tuple(dict.fromkeys(row[0] for row in rows))
        seats = tuple(places) if places else tuple(dict.fromkeys(row[1] for row in rows))
        name_at = {name: i for i, name in enumerate(names)}
        place_at = {place: j for j, place in enumerate(seats)}
        counts = np.zeros((len(names), len(seats), len(header) - 2))
        for name, place, *values in rows:
            counts[name_at[name], place_at[place]] = [int(value) for value in values]
        return cls(names, seats, counts, tuple(header[2:]))
