"""Do names take off with telenovelas and World Cups? The rule is in `study/takeoff/RULE.md`."""

from __future__ import annotations

import csv
import json
from collections.abc import Mapping
from pathlib import Path
from typing import Any

import numpy as np

from brnames.takeoff import (
    FIRST_YEAR,
    LEAST_PEOPLE,
    Effect,
    Event,
    Jump,
    YearTable,
    clear_jump,
    coincidences,
    event_effect,
    largest_jump,
)

LEADS = 4  # first names of the cast list
MINOR_FROM = 10
LARGEST = 100
SEED = 7
# On the site, a character counts as a coincidence only near the top of the cast list.
SHOWN_CHARACTERS = 10


def _calendar(events: Mapping[str, Any]) -> dict[str, set[int]]:
    calendar: dict[str, set[int]] = {}
    for telenovela in events["telenovelas"]:
        for name in telenovela["characters"]:
            calendar.setdefault(name, set()).add(telenovela["year"])
    for cup in events["world_cups"]:
        for name in cup["players"]:
            calendar.setdefault(name, set()).add(cup["year"])
    return calendar


def _summary(effect: Effect) -> dict[str, Any]:
    return {
        "names": effect.names,
        "events": effect.events,
        "difference": round(effect.difference, 3),
        "interval_95": [round(edge, 3) for edge in effect.interval],
        "percent": round(100 * (np.exp(effect.difference) - 1)),
    }


def _jumps(table: YearTable) -> list[Jump]:
    """The largest jump of each name with enough people, highest score first."""
    first, last = 1945 - FIRST_YEAR, 1995 - FIRST_YEAR
    known = [name for name, row in table.counts.items() if row[first : last + 1].sum() >= LEAST_PEOPLE]
    jumps = [jump for name in known if (jump := largest_jump(table, name))]
    return sorted(jumps, key=lambda jump: -jump.score)


def run_takeoff_study(data: Path, known: Path) -> dict[str, Any]:
    """The numbers of the study, on the names that nobody had looked at."""
    table = YearTable.load(data / "years.csv.gz")
    events = json.loads((data / "events.json").read_text(encoding="utf-8"))
    seen = set(known.read_text(encoding="utf-8").split())
    calendar = _calendar(events)

    def new(pairs: list[Event]) -> list[Event]:
        return [pair for pair in pairs if pair[0] not in seen]

    leads = [(name, show["year"]) for show in events["telenovelas"] for name in show["characters"][:LEADS]]
    minor = [(name, show["year"]) for show in events["telenovelas"] for name in show["characters"][MINOR_FROM:]]
    players = [(name, cup["year"]) for cup in events["world_cups"] for name in cup["players"]]
    rng = np.random.default_rng(SEED)
    lead_effect = event_effect(table, new(leads), calendar, rng)
    player_effect = event_effect(table, new(players), calendar, rng)
    minor_effect = event_effect(table, new(minor), calendar, rng)
    gap = lead_effect.draws - minor_effect.draws
    largest = [jump for jump in _jumps(table) if jump.name not in seen][:LARGEST]
    found, by_chance, p_value = coincidences(largest, calendar, rng)
    return {
        "T1_lead_characters": _summary(lead_effect),
        "T2_world_cup_players": _summary(player_effect),
        "minor_characters": _summary(minor_effect),
        "T3_lead_minus_minor": {
            "difference": round(lead_effect.difference - minor_effect.difference, 3),
            "interval_95": [round(float(edge), 3) for edge in np.quantile(gap, [0.025, 0.975])],
        },
        "T4_largest_jumps": {
            "jumps": len(largest),
            "with_an_event": found,
            "with_shuffled_years": round(by_chance, 1),
            "p_value": round(p_value, 4),
        },
    }


def write_takeoffs(data: Path, output: Path) -> int:
    """The clear take-offs for the site, each with an event of the list if one coincides."""
    table = YearTable.load(data / "births.csv.gz")
    lists = [json.loads((data / file).read_text(encoding="utf-8")) for file in ("events.json", "events_recent.json")]
    cups = [cup for events in lists for cup in events["world_cups"]]
    telenovelas = [show for events in lists for show in events["telenovelas"]]

    def event_of(jump: Jump) -> tuple[str, str]:
        years = (jump.year, jump.year - 1)
        for cup in cups:
            if cup["year"] in years and jump.name in cup["players"]:
                return "world_cup", str(cup["year"])
        for show in telenovelas:
            if show["year"] in years and jump.name in show["characters"][:SHOWN_CHARACTERS]:
                return "telenovela", f"{show['title']} ({show['year']})"
        return "", ""

    clear = [jump for name in table.counts if (jump := clear_jump(table, name))]
    clear.sort(key=lambda jump: (jump.year, -jump.score))
    with output.open("w", encoding="utf-8", newline="") as file:
        writer = csv.writer(file, lineterminator="\n")
        writer.writerow(["name", "year", "ratio", "score", "people", "event", "event_name"])
        for jump in clear:
            row = [jump.name, jump.year, round(jump.ratio, 1), round(jump.score, 1), jump.people]
            writer.writerow([*row, *event_of(jump)])
    return len(clear)
