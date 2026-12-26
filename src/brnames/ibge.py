"""Reads the open data service of IBGE, the Brazilian statistics office."""

from __future__ import annotations

import json
import time
import urllib.request
from collections.abc import Callable, Iterable, Sequence
from concurrent.futures import ThreadPoolExecutor
from typing import Any

import numpy as np

from brnames.table import DECADES, NameTable

NAMES_URL = "https://servicodados.ibge.gov.br/api/v2/censos/nomes/"
PERIODS = ("1930[", *(f"[{start},{start + 10}[" for start in range(1930, 2001, 10)))
NAMES_PER_REQUEST = 40
WORKERS = 6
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
