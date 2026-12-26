"""The year a name took off, from people counted by first name and year of birth."""

from __future__ import annotations

import csv
import gzip
import io
from collections.abc import Callable, Iterable, Iterator, Mapping, Sequence
from dataclasses import dataclass
from pathlib import Path

import numpy as np

from brnames.table import Floats

FIRST_YEAR, LAST_YEAR = 1941, 1998
FIRST_EVENT, LAST_EVENT = 1945, 1994  # each year needs four years before it and one after
BEFORE = 4
WINDOW = 2
# The study stops in 1994. The site goes on with later births, which are fewer: few people run for office so young.
LAST_EVENT_SHOWN = 2001
LEAST_PEOPLE = 40
LEAST_IN_JUMP = 8
HALF = 0.5  # people added to a count, so that zero has a logarithm

# A take-off that the site shows: far beyond chance, and at least three times the earlier share.
CLEAR_SCORE = 6.0
CLEAR_RATIO = 3.0
CLEAR_PEOPLE = 15


@dataclass(frozen=True)
class YearTable:
    """`counts[name]`: people born in each year from FIRST_YEAR on; `everyone`: with any name."""

    counts: Mapping[str, Floats]
    everyone: Floats

    @classmethod
    def load(cls, path: Path) -> YearTable:
        with gzip.open(path, "rt", encoding="utf-8", newline="") as file:
            rows = list(csv.reader(file))[1:]
        table = {name: np.array([float(value) for value in values]) for name, *values in rows}
        return cls({name: row for name, row in table.items() if name != "*"}, table["*"])

    def save(self, path: Path) -> None:
        text = io.StringIO()
        writer = csv.writer(text, lineterminator="\n")
        writer.writerow(["name", *range(FIRST_YEAR, FIRST_YEAR + len(self.everyone))])
        for name, row in [("*", self.everyone), *sorted(self.counts.items())]:
            writer.writerow([name, *row.astype(int).tolist()])
        with path.open("wb") as raw, gzip.GzipFile("", "wb", fileobj=raw, mtime=0) as packed:
            packed.write(text.getvalue().encode())


@dataclass(frozen=True)
class Jump:
    name: str
    year: int
    score: float
    """Standard deviations above what the four years before would give."""
    ratio: float
    people: int
    """People with the name born in the year and in the next one."""

    @property
    def is_clear(self) -> bool:
        return self.score >= CLEAR_SCORE and self.ratio >= CLEAR_RATIO and self.people >= CLEAR_PEOPLE


def _jumps(table: YearTable, name: str, last_event: int) -> Iterator[Jump]:
    row, everyone = table.counts[name], table.everyone
    for year in range(FIRST_EVENT, last_event + 1):
        i = year - FIRST_YEAR
        people = row[i : i + WINDOW].sum()
        if people < LEAST_IN_JUMP:
            continue
        share_before = (row[i - BEFORE : i].sum() + HALF) / everyone[i - BEFORE : i].sum()
        expected = share_before * everyone[i : i + WINDOW].sum()
        score = (people - expected) / np.sqrt(expected)
        yield Jump(name, year, float(score), float(people / expected), int(people))


def largest_jump(table: YearTable, name: str) -> Jump | None:
    """The year of the study in which the name rose most against its four years before."""
    return max(_jumps(table, name, LAST_EVENT), key=lambda jump: jump.score, default=None)


def clear_jump(table: YearTable, name: str) -> Jump | None:
    """The largest take-off that is clear enough for the site, if any."""
    clear = (jump for jump in _jumps(table, name, LAST_EVENT_SHOWN) if jump.is_clear)
    return max(clear, key=lambda jump: jump.score, default=None)


def acceleration(table: YearTable, name: str, year: int) -> float | None:
    """How much faster the log share rises in `year` than two years earlier; None with too few people."""
    row = table.counts.get(name)
    if row is None or not FIRST_EVENT <= year <= LAST_EVENT:
        return None
    rate = row.sum() / table.everyone.sum()
    i = year - FIRST_YEAR
    if rate * table.everyone[i : i + WINDOW].sum() < LEAST_IN_JUMP:
        return None

    def log_share(start: int) -> float:
        people = row[start : start + WINDOW].sum() + HALF
        everyone = table.everyone[start : start + WINDOW].sum() + HALF / rate
        return float(np.log(people / everyone))

    return log_share(i) - 2 * log_share(i - 2) + log_share(i - 4)


Event = tuple[str, int]


@dataclass(frozen=True)
class Effect:
    names: int
    events: int
    difference: float
    draws: Floats

    @property
    def interval(self) -> tuple[float, float]:
        low, high = np.quantile(self.draws, [0.025, 0.975])
        return float(low), float(high)


def event_effect(
    table: YearTable,
    events: Iterable[Event],
    calendar: Mapping[str, set[int]],
    rng: np.random.Generator,
    draws: int = 2000,
) -> Effect:
    """Mean acceleration in the year of an event, minus the same names in years far from any event of theirs."""
    at_event: dict[str, list[float]] = {}
    for name, year in dict.fromkeys(events):
        value = acceleration(table, name, year)
        if value is not None:
            at_event.setdefault(name, []).append(value)
    differences, used = [], 0
    for name, values in at_event.items():
        quiet = [
            value
            for year in range(FIRST_EVENT, LAST_EVENT + 1)
            if all(abs(year - other) >= BEFORE for other in calendar[name])
            and (value := acceleration(table, name, year)) is not None
        ]
        if quiet:
            differences.append(np.mean(values) - np.mean(quiet))
            used += len(values)
    sample = np.array(differences)
    means = np.array([sample[rng.integers(0, len(sample), len(sample))].mean() for _ in range(draws)])
    return Effect(len(sample), used, float(sample.mean()), means)


def coincidences(
    jumps: Sequence[Jump], calendar: Mapping[str, set[int]], rng: np.random.Generator, shuffles: int = 1000
) -> tuple[int, float, float]:
    """Jumps with an event in the same year or the year before, the mean with shuffled years, and the p-value."""

    def hits(years_of: Callable[[str], Iterable[int]]) -> int:
        return sum(any(year in (jump.year, jump.year - 1) for year in years_of(jump.name)) for jump in jumps)

    found = hits(lambda name: calendar.get(name, ()))
    events = [(name, year) for name, years in calendar.items() for year in years]
    years = np.array([year for _, year in events])
    by_chance = []
    for _ in range(shuffles):
        shuffled: dict[str, set[int]] = {}
        for (name, _), year in zip(events, rng.permutation(years).tolist(), strict=True):
            shuffled.setdefault(name, set()).add(year)
        by_chance.append(hits(lambda name, years=shuffled: years.get(name, ())))  # type: ignore[misc]
    p_value = (1 + sum(count >= found for count in by_chance)) / (shuffles + 1)
    return found, float(np.mean(by_chance)), p_value
