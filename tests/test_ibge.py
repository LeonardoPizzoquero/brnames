import io
import urllib.error
import urllib.request
from typing import Any

import pytest

from brnames import ibge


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
