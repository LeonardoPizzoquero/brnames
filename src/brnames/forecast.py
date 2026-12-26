"""Do the states that lead help to forecast the names of the 2000s in the others?"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass

import numpy as np
from numpy.typing import NDArray

from brnames.lead import LEAST_EXPECTED, SMOOTHING, Mask
from brnames.table import DECADES, Floats, NameTable

FIRST_TARGET = 5  # 1970s: the features need two earlier decades
LAST_TARGET = len(DECADES) - 1
RIDGE = 1e-3
OWN_AND_COUNTRY = [0, 1, 2, 3, 4]
WITH_LEADERS = [*OWN_AND_COUNTRY, 5, 6]


@dataclass(frozen=True)
class ForecastResult:
    names: int
    error_same_as_before: float
    error_own_and_country: float
    error_with_leaders: float
    gain_percent: float
    gain_interval: tuple[float, float]


def _log_share(counts: Floats) -> Floats:
    shares: Floats = np.log((counts + SMOOTHING) / (counts.sum(0) + SMOOTHING * len(counts)))
    return shares


def _rows(table: NameTable, leaders: Sequence[int]) -> tuple[Floats, Floats, NDArray[np.int64], NDArray[np.int64]]:
    counts, country = table.counts, table.counts.sum(1)
    features, targets, names, decades = [], [], [], []
    for t in range(FIRST_TARGET, LAST_TARGET + 1):
        for j in range(len(table.places)):
            own = _log_share(counts[:, j])
            rest = _log_share(country - counts[:, j])
            ahead = _log_share(counts[:, [i for i in leaders if i != j]].sum(1))
            known = np.exp(rest[:, t - 1]) * counts[:, j, t - 1].sum() >= LEAST_EXPECTED
            columns = np.column_stack(
                [
                    np.ones(len(own)),
                    own[:, t - 1],
                    own[:, t - 1] - own[:, t - 2],
                    rest[:, t - 1] - own[:, t - 1],
                    rest[:, t - 1] - rest[:, t - 2],
                    ahead[:, t - 1] - own[:, t - 1],
                    ahead[:, t - 1] - ahead[:, t - 2],
                ]
            )
            features.append(columns[known])
            targets.append(own[known, t])
            names.append(np.flatnonzero(known))
            decades.append(np.full(known.sum(), t))
    return np.concatenate(features), np.concatenate(targets), np.concatenate(names), np.concatenate(decades)


def forecast_gain(
    table: NameTable, known: Mask, new: Mask, leaders: Sequence[int], *, draws: int = 4000, seed: int = 3
) -> ForecastResult:
    """Fits on earlier decades of the `known` names, then forecasts the 2000s of the `new` ones."""
    features, targets, names, decades = _rows(table, leaders)
    train = known[names] & (decades < LAST_TARGET)
    test = new[names] & (decades == LAST_TARGET)

    def errors(columns: list[int]) -> Floats:
        x = features[train][:, columns]
        # Ridge as extra rows. The normal equations (x.T @ x) crash NumPy on some Windows machines.
        rows = np.vstack([x, np.sqrt(RIDGE) * np.eye(len(columns))])
        weights = np.linalg.lstsq(rows, np.append(targets[train], np.zeros(len(columns))), rcond=None)[0]
        missed: Floats = np.abs(features[test][:, columns] @ weights - targets[test])
        return missed

    base, better = errors(OWN_AND_COUNTRY), errors(WITH_LEADERS)
    unique, group = np.unique(names[test], return_inverse=True)
    base_sum, better_sum = np.bincount(group, base), np.bincount(group, better)
    rng = np.random.default_rng(seed)
    gains = []
    for _ in range(draws):
        drawn = rng.integers(0, len(unique), len(unique))
        gains.append(100 * (1 - better_sum[drawn].sum() / base_sum[drawn].sum()))
    low, high = np.quantile(gains, [0.025, 0.975])
    return ForecastResult(
        names=len(unique),
        error_same_as_before=float(np.abs(features[test][:, 1] - targets[test]).mean()),
        error_own_and_country=float(base.mean()),
        error_with_leaders=float(better.mean()),
        gain_percent=float(100 * (1 - better.sum() / base.sum())),
        gain_interval=(float(low), float(high)),
    )
