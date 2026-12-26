import numpy as np
import pytest

from brnames.lead import lead_in_years
from brnames.table import DECADES, Floats

NAMES = 400
PEOPLE = 5_000_000
rng = np.random.default_rng(0)
PEAK = rng.uniform(-3, 12, NAMES)
WIDTH = rng.uniform(1.5, 3, NAMES)
SIZE = rng.lognormal(0, 0.5, NAMES)
EVERY_NAME = np.ones(NAMES, dtype=bool)


def fashion(years_ahead: float = 0, taste: Floats | None = None) -> Floats:
    """Names that come and go as smooth waves, seen `years_ahead` of time."""
    time = np.arange(len(DECADES)) + years_ahead / 10
    shares = SIZE[:, None] * np.exp(-(((time - PEAK[:, None]) / WIDTH[:, None]) ** 2) / 2)
    if taste is not None:
        shares *= taste[:, None]
    counts: Floats = np.round(PEOPLE * shares / shares.sum(0))
    return counts


@pytest.mark.parametrize("years", [-5.0, -2.0, 0.0, 3.0])
def test_recovers_a_known_lead(years: float) -> None:
    assert lead_in_years(fashion(years), fashion(), EVERY_NAME) == pytest.approx(years, abs=0.5)


def test_a_lasting_taste_is_not_a_lead() -> None:
    # The place prefers names that rise late, in every decade alike.
    place = fashion(0, np.exp(0.05 * (PEAK - PEAK.mean())))
    kept = lead_in_years(place, fashion(), EVERY_NAME, remove_taste=False)
    removed = lead_in_years(place, fashion(), EVERY_NAME)
    assert kept > 1
    assert abs(removed) < kept / 3


def test_too_few_people_give_no_answer() -> None:
    assert np.isnan(lead_in_years(fashion() / 1e6, fashion(), EVERY_NAME))
