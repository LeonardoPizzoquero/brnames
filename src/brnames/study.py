"""Runs the whole study on the data of this repository. The rule is in `study/RULE.md`."""

from __future__ import annotations

import csv
from pathlib import Path
from typing import Any

import numpy as np
from scipy.stats import binomtest, spearmanr

from brnames.forecast import forecast_gain
from brnames.lead import Mask, capital_leads, leads
from brnames.table import STATES, Floats, NameTable

LEADERS = 5
HALVINGS = 200


def _agreement(first: Floats, second: Floats) -> float:
    return round(float(spearmanr(first, second).statistic), 2)


def _read(path: Path) -> list[dict[str, str]]:
    with path.open(encoding="utf-8", newline="") as file:
        return list(csv.DictReader(file))


def _by_place(places: tuple[str, ...], values: Floats) -> dict[str, float | None]:
    """Places from the one most ahead to the one most behind; None where there are too few people."""
    order = np.argsort(-np.nan_to_num(values, nan=-np.inf))
    return {places[i]: None if np.isnan(values[i]) else round(float(values[i]), 1) + 0.0 for i in order}


def _halves_agree(table: NameTable, chosen: Mask, seed: int = 1) -> float:
    rng = np.random.default_rng(seed)
    index, scores = np.flatnonzero(chosen), []
    for _ in range(HALVINGS):
        half = np.zeros(len(chosen), dtype=bool)
        half[rng.permutation(index)[: len(index) // 2]] = True
        scores.append(_agreement(leads(table, half), leads(table, chosen & ~half)))
    return round(float(np.median(scores)), 2)


def run_study(data: Path) -> dict[str, Any]:
    """All the numbers of the study, ready for JSON."""
    everything = NameTable.load(data / "names.csv.gz", tuple(STATES.values()))
    listed = _read(data / "study_names.csv")
    states_info = {row["state"]: row for row in _read(data / "states.csv")}
    table = everything.select([row["name"] for row in listed])
    known = np.array([row["group"] == "open" for row in listed])
    male = np.array([row["sex"] == "M" for row in listed])
    closed = ~known

    cities = NameTable.load(data / "cities.csv.gz")
    city_info = {row["code"]: row for row in _read(data / "cities.csv")}
    rows = {name: i for i, name in enumerate(cities.names)}
    counts = np.stack([cities.counts[rows[n]] if n in rows else np.zeros(cities.counts.shape[1:]) for n in table.names])
    cities = NameTable(table.names, cities.places, counts)
    capital_seats = [cities.places.index(states_info[state]["capital"]) for state in table.places]
    capitals = NameTable(table.names, table.places, cities.counts[:, capital_seats])

    lead_known, lead_closed = leads(table, known), leads(table, closed)
    income = np.array([float(states_info[state]["income_1991"]) for state in table.places])
    # The Federal District is a single city: it has no "rest of the state".
    ahead = {
        state: gap
        for state, gap in zip(table.places, capital_leads(table, capitals, closed), strict=True)
        if state != "DF" and not np.isnan(gap)
    }
    wins = sum(1 for gap in ahead.values() if gap > 0)
    leaders = np.argsort(-lead_known)[:LEADERS].tolist()
    forecast = forecast_gain(table, known, closed, leaders)

    listed_names = set(table.names)
    later = np.array([name not in listed_names for name in everything.names])
    lead_later = leads(everything, later)
    lead_cities = leads(cities, closed, country=table.counts.sum(1))
    city_names = tuple(f"{city_info[code]['name']}/{city_info[code]['state']}" for code in cities.places)

    return {
        "names": {"known": int(known.sum()), "closed": int(closed.sum()), "later": int(later.sum())},
        "H1_order_of_states": {
            "agreement_known_closed": _agreement(lead_known, lead_closed),
            "agreement_study_later": _agreement(leads(table, known | closed), lead_later),
            "agreement_of_halves_closed": _halves_agree(table, closed),
            "agreement_men_women_closed": _agreement(leads(table, closed & male), leads(table, closed & ~male)),
        },
        "H2_income": {"agreement_with_income_1991": _agreement(lead_closed, income)},
        "H3_capitals": {
            "ahead": wins,
            "measured": len(ahead),
            "p_value": float(binomtest(wins, len(ahead), alternative="greater").pvalue),
        },
        "H4_forecast": {
            "gain_percent": round(forecast.gain_percent, 1),
            "interval_95": [round(edge, 1) for edge in forecast.gain_interval],
            "error_same_as_before": round(forecast.error_same_as_before, 3),
            "error_own_and_country": round(forecast.error_own_and_country, 3),
            "error_with_leaders": round(forecast.error_with_leaders, 3),
        },
        "lead_in_years": {
            "states_closed_names": _by_place(table.places, lead_closed),
            "states_later_names": _by_place(table.places, lead_later),
            "states_closed_names_with_taste": _by_place(table.places, leads(table, closed, remove_taste=False)),
            "cities_closed_names": _by_place(city_names, lead_cities),
        },
    }
