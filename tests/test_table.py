from pathlib import Path

import numpy as np
import pytest

from brnames.table import DECADES, DECADES_2022, STATES, NameTable

DATA = Path(__file__).parents[1] / "data"


@pytest.fixture
def table() -> NameTable:
    counts = np.zeros((2, 2, len(DECADES)))
    counts[0, 0, 7] = 12
    counts[1] = 3
    return NameTable(("ANA", "BIA"), ("RJ", "SP"), counts)


def test_survives_a_round_trip(table: NameTable, tmp_path: Path) -> None:
    table.save(tmp_path / "a.csv.gz")
    again = NameTable.load(tmp_path / "a.csv.gz", table.places)
    assert (again.names, again.places) == (table.names, table.places)
    np.testing.assert_array_equal(again.counts, table.counts)


def test_same_table_gives_same_bytes(table: NameTable, tmp_path: Path) -> None:
    table.save(tmp_path / "a.csv.gz")
    table.save(tmp_path / "b.csv.gz")
    assert (tmp_path / "a.csv.gz").read_bytes() == (tmp_path / "b.csv.gz").read_bytes()


def test_selects_names_in_the_given_order(table: NameTable) -> None:
    assert table.select(["BIA", "ANA"]).counts[1, 0, 7] == 12
    with pytest.raises(KeyError, match="CAIO"):
        table.select(["CAIO"])


def test_rejects_counts_of_another_shape() -> None:
    with pytest.raises(ValueError, match="expected"):
        NameTable(("ANA",), ("RJ",), np.zeros((1, 1, 3)))


def test_the_data_has_every_state_and_a_country_at_least_as_large() -> None:
    states = NameTable.load(DATA / "names.csv.gz", tuple(STATES.values()))
    country = NameTable.load(DATA / "country.csv.gz")
    assert states.names == country.names
    assert (states.counts.sum((0, 2)) > 0).all()
    assert states.counts.sum() < country.counts.sum()


def test_the_2022_data_goes_together() -> None:
    states = NameTable.load(DATA / "names_2022.csv.gz", tuple(STATES.values()))
    country = NameTable.load(DATA / "country_2022.csv.gz")
    assert states.names == country.names
    assert states.decades == country.decades == DECADES_2022
    assert states.counts.sum() < country.counts.sum()
    enzo = states.names.index("ENZO")
    assert country.counts[enzo, 0, DECADES_2022.index("2010s")] > 200_000
