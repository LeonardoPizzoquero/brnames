"""Reads the open data service of IBGE, the Brazilian statistics office."""

from __future__ import annotations

import json
import time
import urllib.request
from collections.abc import Callable, Iterable, Mapping, Sequence
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any

import numpy as np

from brnames.table import DECADES, DECADES_2022, STATES, NameTable

NAMES_URL = "https://servicodados.ibge.gov.br/api/v2/censos/nomes/"
RANKING_URL = "https://servicodados.ibge.gov.br/api/v3/nomes/2022/localidade/"
PERIODS = ("1930[", *(f"[{start},{start + 10}[" for start in range(1930, 2001, 10)))
NAMES_PER_REQUEST = 40
WORKERS = 6
FIRST_DECADE_2022 = 1930
ATTEMPTS = 5

Fetch = Callable[[str], Any]


def fetch_json(url: str) -> Any:
    """Downloads JSON, with a pause that grows after each failure."""
    for attempt in range(ATTEMPTS):
        try:
            request = urllib.request.Request(url, headers={"User-Agent": "brnames"})
            with urllib.request.urlopen(request, timeout=30) as response:
                return json.load(response)
        except (OSError, ValueError):
            if attempt == ATTEMPTS - 1:
                raise
            time.sleep(1 + 2 * attempt)
    raise AssertionError("unreachable")


def fetch_ranking(places: Iterable[int], decades: Iterable[int], fetch: Fetch = fetch_json) -> dict[str, str]:
    """The names in any top 20 by place, decade and sex, each with the sex of most of its rankings."""
    jobs = [(sex, decade, place) for sex in "MF" for decade in decades for place in places]
    urls = [f"{NAMES_URL}ranking?decada={d}&localidade={p}&sexo={s}" for s, d, p in jobs]
    seen: dict[str, list[str]] = {}
    with ThreadPoolExecutor(WORKERS) as pool:
        for (sex, _, _), answer in zip(jobs, pool.map(fetch, urls), strict=True):
            for block in answer:
                for entry in block["res"]:
                    seen.setdefault(entry["nome"], []).append(sex)
    return {name: "M" if sexes.count("M") >= sexes.count("F") else "F" for name, sexes in sorted(seen.items())}


def fetch_counts(names: Sequence[str], places: Sequence[int | str], fetch: Fetch = fetch_json) -> NameTable:
    """People by name, place (code of a state or city, or "BR") and decade of birth."""
    batches = [names[i : i + NAMES_PER_REQUEST] for i in range(0, len(names), NAMES_PER_REQUEST)]
    jobs = [(seat, batch) for seat in range(len(places)) for batch in batches]
    urls = [f"{NAMES_URL}{'%7C'.join(batch)}?localidade={places[seat]}" for seat, batch in jobs]
    position = {name: i for i, name in enumerate(names)}
    counts = np.zeros((len(names), len(places), len(DECADES)))
    with ThreadPoolExecutor(WORKERS) as pool:
        for (seat, _), answer in zip(jobs, pool.map(fetch, urls), strict=True):
            for block in answer:
                for entry in block["res"]:
                    counts[position[block["nome"]], seat, PERIODS.index(entry["periodo"])] = entry["frequencia"]
    return NameTable(tuple(names), tuple(str(place) for place in places), counts)


def fetch_totals_2022(least: int, fetch: Fetch = fetch_json) -> dict[str, int]:
    """People by name in the whole country, for the names with at least `least` people."""
    totals: dict[str, int] = {}
    page = 0
    while True:
        page += 1
        answer = fetch(f"{RANKING_URL}0/ranking/nome?page={page}")
        for entry in answer["items"]:
            if entry["frequencia"] < least:
                return totals
            totals[entry["nome"].upper()] = entry["frequencia"]
        if page >= answer["totalPages"]:
            return totals


def fetch_ranking_2022(place: int, decade: int, fetch: Fetch = fetch_json) -> dict[str, int]:
    """Every name that the 2022 census publishes for a place (0 is the country) and a decade of birth.

    The decade 1930 is everyone born before 1940, and 2020 goes up to July 2022.
    """
    url = f"{RANKING_URL}{place}/ranking/nome?decada={decade}&page="
    counts: dict[str, int] = {}
    page = pages = 1
    while page <= pages:
        answer = fetch(f"{url}{page}")
        pages = answer["totalPages"]
        counts.update((entry["nome"].upper(), entry["frequencia"]) for entry in answer["items"])
        page += 1
    return counts


def table_2022(
    rankings: Mapping[tuple[int, int], Mapping[str, int]], places: Mapping[int, str], names: Sequence[str]
) -> NameTable:
    """The rankings of each place and decade as one table with only these names."""
    position = {name: i for i, name in enumerate(names)}
    counts = np.zeros((len(names), len(places), len(DECADES_2022)))
    for seat, place in enumerate(places):
        for step in range(len(DECADES_2022)):
            for name, people in rankings[place, FIRST_DECADE_2022 + 10 * step].items():
                if name in position:
                    counts[position[name], seat, step] = people
    return NameTable(tuple(names), tuple(places.values()), counts, DECADES_2022)


def fetch_census_2022(names: Sequence[str], fetch: Fetch = fetch_json) -> tuple[NameTable, NameTable]:
    """The names by state and in the country. It asks for about 15,000 pages and takes some ten minutes."""
    places = {0: "BR", **STATES}
    decades = [FIRST_DECADE_2022 + 10 * step for step in range(len(DECADES_2022))]
    jobs = [(place, decade) for place in places for decade in decades]
    with ThreadPoolExecutor(WORKERS) as pool:
        rankings = dict(zip(jobs, pool.map(lambda job: fetch_ranking_2022(job[0], job[1], fetch), jobs), strict=True))
    return table_2022(rankings, STATES, names), table_2022(rankings, {0: "BR"}, names)


LEAST_TOTAL_2022 = 2000


def write_census_2022(data: Path, fetch: Fetch = fetch_json) -> None:
    """Writes `names_2022.csv.gz`, `country_2022.csv.gz` and `totals_2022.csv`."""
    totals = fetch_totals_2022(LEAST_TOTAL_2022, fetch)
    names = sorted(totals)
    states, country = fetch_census_2022(names, fetch)
    save_census_2022(data, totals, states, country)


def save_census_2022(data: Path, totals: Mapping[str, int], states: NameTable, country: NameTable) -> None:
    states.save(data / "names_2022.csv.gz")
    country.save(data / "country_2022.csv.gz")
    lines = ["name,people", *(f"{name},{totals[name]}" for name in sorted(totals))]
    (data / "totals_2022.csv").write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
