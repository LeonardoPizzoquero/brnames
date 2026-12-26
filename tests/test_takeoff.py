"""The year a name took off: the measures on made-up names, and the published study."""

import csv
import json
from pathlib import Path

import numpy as np
import pytest

from brnames.cli import main
from brnames.takeoff import (
    FIRST_YEAR,
    LAST_YEAR,
    YearTable,
    acceleration,
    clear_jump,
    coincidences,
    event_effect,
    largest_jump,
)

ROOT = Path(__file__).parents[1]
YEARS = LAST_YEAR - FIRST_YEAR + 1


@pytest.fixture
def table() -> YearTable:
    star = np.full(YEARS, 2.0)
    star[1970 - FIRST_YEAR :] = 60
    steady = 20 * 1.05 ** np.arange(YEARS)
    return YearTable({"STAR": star, "STEADY": steady, "RARE": np.eye(1, YEARS, 30)[0]}, np.full(YEARS, 50_000.0))


def test_finds_the_year_of_a_jump(table: YearTable) -> None:
    jump = largest_jump(table, "STAR")
    assert jump is not None
    assert jump.year == 1970
    assert jump.people == 120
    assert jump.ratio == pytest.approx(28, abs=2)
    assert jump.is_clear


def test_a_steady_rise_is_not_a_jump(table: YearTable) -> None:
    jump = largest_jump(table, "STEADY")
    assert jump is not None
    assert not jump.is_clear
    assert acceleration(table, "STEADY", 1970) == pytest.approx(0, abs=0.02)
    assert (acceleration(table, "STAR", 1970) or 0) > 2


def test_the_site_shows_the_largest_clear_jump_and_later_years() -> None:
    row = np.zeros(LAST_YEAR - FIRST_YEAR + 5)
    row[1981 - FIRST_YEAR : 1984 - FIRST_YEAR] = 2, 12, 10
    late = np.zeros(len(row))
    late[1999 - FIRST_YEAR :] = 9
    table = YearTable({"HIDDEN": row, "LATE": late}, np.full(len(row), 5_000.0))
    largest, clear, later = largest_jump(table, "HIDDEN"), clear_jump(table, "HIDDEN"), clear_jump(table, "LATE")
    assert largest is not None
    assert clear is not None
    assert later is not None
    assert (largest.year, largest.is_clear) == (1981, False)
    assert clear.year == 1982
    assert later.year == 1999
    assert largest_jump(table, "LATE") is None


def test_needs_enough_people(table: YearTable) -> None:
    assert largest_jump(table, "RARE") is None
    assert acceleration(table, "RARE", 1970) is None
    assert acceleration(table, "NOBODY", 1970) is None
    assert acceleration(table, "STAR", 1930) is None


def test_an_effect_compares_with_quiet_years(table: YearTable) -> None:
    rng = np.random.default_rng(0)
    events = [("STAR", 1970), ("STEADY", 1970), ("NOBODY", 1970)]
    effect = event_effect(table, events, {"STAR": {1970}, "STEADY": {1970}, "NOBODY": {1970}}, rng, draws=200)
    assert (effect.names, effect.events) == (2, 2)
    assert effect.difference > 1
    assert effect.interval[0] <= effect.difference <= effect.interval[1]


def test_counts_coincidences(table: YearTable) -> None:
    jump = largest_jump(table, "STAR")
    assert jump is not None
    calendar = {"STAR": {1969}, **{f"OTHER{i}": {1950 + i % 10} for i in range(50)}}
    found, by_chance, p_value = coincidences([jump], calendar, np.random.default_rng(0), shuffles=200)
    assert found == 1
    assert by_chance < 0.2
    assert p_value < 0.1


def test_survives_a_round_trip(table: YearTable, tmp_path: Path) -> None:
    table.save(tmp_path / "years.csv.gz")
    again = YearTable.load(tmp_path / "years.csv.gz")
    assert again.counts.keys() == table.counts.keys()
    np.testing.assert_array_equal(again.counts["STAR"], table.counts["STAR"])
    np.testing.assert_array_equal(again.everyone, table.everyone)


def test_the_published_study_can_be_repeated(tmp_path: Path) -> None:
    assert main(["takeoff", "--output", str(tmp_path / "results.json")]) == 0
    again = json.loads((tmp_path / "results.json").read_text(encoding="utf-8"))
    published = json.loads((ROOT / "study" / "takeoff" / "results.json").read_text(encoding="utf-8"))
    assert again.keys() == published.keys()
    for section, values in published.items():
        for key, value in values.items():
            tolerance = 0.5 if key == "with_shuffled_years" else 0.011
            assert again[section][key] == pytest.approx(value, abs=tolerance), (section, key)


def test_the_published_takeoffs_can_be_repeated(tmp_path: Path) -> None:
    assert main(["takeoffs", "--output", str(tmp_path / "takeoffs.csv")]) == 0
    text = (tmp_path / "takeoffs.csv").read_text(encoding="utf-8")
    assert text == (ROOT / "data" / "takeoffs.csv").read_text(encoding="utf-8")
    rows = {row["name"]: row for row in csv.DictReader(text.splitlines())}
    assert (rows["AMARILDO"]["year"], rows["AMARILDO"]["event"]) == ("1962", "world_cup")
    assert rows["EDIPO"]["event_name"] == "Mandala (1987)"
