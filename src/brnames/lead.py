"""How many years a place is ahead of the rest of the country."""

from __future__ import annotations

import numpy as np
from numpy.typing import NDArray

from brnames.table import DECADES, Floats, NameTable

MIDDLE_DECADES = np.arange(4, 8)  # 1960s to 1990s: each one needs a decade before and one after
SMOOTHING = 5.0  # people added to every count, so that a hidden count has a finite logarithm
LEAST_EXPECTED = 30.0  # people a name should have in the place, going by its share in the rest of the country
MOST_WEIGHT = 2000.0
LEAST_DECADES = 3
CENTERING_ROUNDS = 20

Mask = NDArray[np.bool_]


def _center(values: Floats, weights: Floats, remove_taste: bool) -> None:
    """Removes, in place, the weighted mean of each decade and, if asked, of each name."""
    for _ in range(CENTERING_ROUNDS):
        values -= (weights * values).sum(0) / weights.sum(0)
        if remove_taste:
            values -= ((weights * values).sum(1) / weights.sum(1))[:, None]


def lead_in_years(place: Floats, rest: Floats, chosen: Mask, remove_taste: bool = True) -> float:
    """Years by which `place` is ahead of `rest`; negative if it is behind, NaN with too few people.

    `place` and `rest` are counts by name and decade. All names enter the shares, only `chosen` names the measure.

    A place that is ahead has more of the names that are rising in the rest of the country and less of the names
    that are falling. So the gap in log share grows with the slope of the name, and the ratio is the lead.
    With `remove_taste`, the average gap of each name is taken out first: a lasting local preference is not a lead.
    """
    count = len(place)
    people = place.sum(0)
    place_share = np.log((place + SMOOTHING) / (people + SMOOTHING * count))
    rest_share = np.log((rest + SMOOTHING) / (rest.sum(0) + SMOOTHING * count))
    slope = (rest_share[:, MIDDLE_DECADES + 1] - rest_share[:, MIDDLE_DECADES - 1]) / 2
    gap = (place_share - rest_share)[:, MIDDLE_DECADES]

    expected = np.exp(rest_share[:, MIDDLE_DECADES]) * people[MIDDLE_DECADES]
    weights = np.sqrt(np.where(expected < LEAST_EXPECTED, 0.0, np.minimum(expected, MOST_WEIGHT)))
    usable = chosen & ((weights > 0).sum(1) >= LEAST_DECADES)
    gap, slope, weights = gap[usable], slope[usable], weights[usable]
    if not usable.any() or not weights.sum(0).all():
        return float("nan")
    _center(gap, weights, remove_taste)
    _center(slope, weights, remove_taste)
    decades = (weights * slope * gap).sum() / (weights * slope * slope).sum()
    return float(10 * decades)


def leads(table: NameTable, chosen: Mask, country: Floats | None = None, remove_taste: bool = True) -> Floats:
    """The lead of every place of the table. `country` is the count of the whole country, by name and decade."""
    whole = table.counts.sum(1) if country is None else country
    return np.array(
        [
            lead_in_years(table.counts[:, j], whole - table.counts[:, j], chosen, remove_taste)
            for j in range(len(table.places))
        ]
    )


def capital_leads(states: NameTable, capitals: NameTable, chosen: Mask) -> Floats:
    """For each state, the lead of its capital minus the lead of the rest of the state."""
    country = states.counts.sum(1)
    result = []
    for j in range(len(states.places)):
        capital = capitals.counts[:, j]
        remainder = np.maximum(states.counts[:, j] - capital, 0)
        other_states = country - states.counts[:, j]
        result.append(lead_in_years(capital, other_states, chosen) - lead_in_years(remainder, other_states, chosen))
    return np.array(result)


assert len(DECADES) == MIDDLE_DECADES[-1] + 2
