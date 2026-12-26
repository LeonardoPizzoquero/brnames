import io
import re
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

import pytest

from brnames import ibge
from brnames.table import STATES, NameTable


def test_counts_land_in_the_right_place_and_decade() -> None:
    asked: list[str] = []

    def fetch(url: str) -> Any:
        asked.append(url)
        if "localidade=33" not in url:
            return []
        periods = [{"periodo": "1930[", "frequencia": 5}, {"periodo": "[2000,2010[", "frequencia": 7}]
        return [{"nome": "ANA", "res": periods}]

    table = ibge.fetch_counts(["ANA", "BIA"], [33, "BR"], fetch)
    assert table.places == ("33", "BR")
    assert table.counts[0, 0].tolist() == [5, 0, 0, 0, 0, 0, 0, 0, 7]
    assert table.counts.sum() == 12
    assert sorted(asked) == [f"{ibge.NAMES_URL}ANA%7CBIA?localidade={place}" for place in ("33", "BR")]


def test_long_lists_are_split() -> None:
    asked: list[str] = []

    def fetch(url: str) -> Any:
        asked.append(url)
        return []

    ibge.fetch_counts([f"N{i}" for i in range(ibge.NAMES_PER_REQUEST + 1)], [33], fetch)
    assert len(asked) == 2


def test_ranking_keeps_the_most_frequent_sex() -> None:
    def fetch(url: str) -> Any:
        names = ["DARCI", "ANA"] if "sexo=F" in url else ["DARCI", "JOSE"]
        return [{"res": [{"nome": name} for name in names]}]

    assert ibge.fetch_ranking([33], [1990], fetch) == {"ANA": "F", "DARCI": "M", "JOSE": "M"}


def test_tries_again_after_a_failure(monkeypatch: pytest.MonkeyPatch) -> None:
    answers: list[Any] = [urllib.error.URLError("busy"), io.BytesIO(b"[1]")]

    def urlopen(*_: Any, **__: Any) -> Any:
        answer = answers.pop(0)
        if isinstance(answer, Exception):
            raise answer
        return answer

    monkeypatch.setattr(urllib.request, "urlopen", urlopen)
    monkeypatch.setattr("time.sleep", lambda _: None)
    assert ibge.fetch_json("https://example.com") == [1]


def test_gives_up_after_many_failures(monkeypatch: pytest.MonkeyPatch) -> None:
    def urlopen(*_: Any, **__: Any) -> Any:
        raise urllib.error.URLError("down")

    monkeypatch.setattr(urllib.request, "urlopen", urlopen)
    monkeypatch.setattr("time.sleep", lambda _: None)
    with pytest.raises(urllib.error.URLError):
        ibge.fetch_json("https://example.com")


def census_2022(url: str) -> Any:
    """Ana everywhere in every decade, on two pages with Bia, who lives only in Rio."""
    page = int(re.findall(r"page=(\d+)", url)[0])
    place = int(re.findall(r"localidade/(\d+)/", url)[0])
    if "decada" not in url:
        items = [
            {"nome": "ana", "frequencia": 5000},
            {"nome": "bia", "frequencia": 2500},
            {"nome": "rara", "frequencia": 9},
        ]
        return {"totalPages": 9, "items": items}
    second = [{"nome": "bia", "frequencia": 3}] if place in (0, 33) else []
    return {"totalPages": 2, "items": [{"nome": "ana", "frequencia": 7}] if page == 1 else second}


def test_downloads_the_2022_census(tmp_path: Path) -> None:
    ibge.write_census_2022(tmp_path, census_2022)
    states = NameTable.load(tmp_path / "names_2022.csv.gz", tuple(STATES.values()))
    country = NameTable.load(tmp_path / "country_2022.csv.gz")
    assert states.names == ("ANA", "BIA")
    assert states.decades[0] == "before_1940"
    assert (states.counts[0] == 7).all()
    assert states.counts[1].sum() == 3 * len(states.decades)
    assert states.counts[1, states.places.index("RJ"), 0] == 3
    assert country.places == ("BR",)
    assert (tmp_path / "totals_2022.csv").read_text(encoding="utf-8") == "name,people\nANA,5000\nBIA,2500\n"
