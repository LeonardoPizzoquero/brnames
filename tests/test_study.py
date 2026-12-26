"""Runs the study once and compares it with the published results."""

import json
from pathlib import Path
from typing import Any

import pytest

from brnames.cli import main

ROOT = Path(__file__).parents[1]


@pytest.fixture(scope="module")
def again(tmp_path_factory: pytest.TempPathFactory) -> dict[str, Any]:
    output = tmp_path_factory.mktemp("study") / "results.json"
    assert main(["study", "--output", str(output)]) == 0
    result: dict[str, Any] = json.loads(output.read_text(encoding="utf-8"))
    return result


def test_the_published_results_can_be_repeated(again: dict[str, Any]) -> None:
    published = json.loads((ROOT / "study" / "results.json").read_text(encoding="utf-8"))
    for section in ("names", "H1_order_of_states", "H2_income", "H3_capitals", "H4_forecast"):
        assert again[section].keys() == published[section].keys()
        for key, value in published[section].items():
            assert again[section][key] == pytest.approx(value, abs=0.011), (section, key)
    for table, places in published["lead_in_years"].items():
        for place, years in places.items():
            assert again["lead_in_years"][table][place] == pytest.approx(years, abs=0.11), (table, place)


def test_the_readme_quotes_the_results(again: dict[str, Any]) -> None:
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    years = again["lead_in_years"]["states_closed_names"]
    for quoted in (
        f"about {years['RJ']} years before",
        f"Rondônia {-years['RO']} years after",
        f"rank correlation {again['H1_order_of_states']['agreement_known_closed']}",
        f"{again['H3_capitals']['ahead']} of the {again['H3_capitals']['measured']}",
        f"rank correlation {again['H2_income']['agreement_with_income_1991']}",
        f"error {again['H4_forecast']['gain_percent']}% lower",
    ):
        assert quoted in readme


def test_prints_without_an_output(capsys: pytest.CaptureFixture[str], monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr("brnames.cli.run_study", lambda _: {"H1": "São Paulo"})
    assert main(["study"]) == 0
    assert "São Paulo" in capsys.readouterr().out
