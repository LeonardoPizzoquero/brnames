# The rule of the study

Written on 26 December 2026, before the data it judges was fetched. Results are in [`results.json`](results.json) and in the
[README](../README.md).

**Data.** IBGE, 2010 census: people by first name, place where they lived and decade of birth.

**Three groups of names** (`data/study_names.csv`, `data/names.csv.gz`):

- *known* (`open`): 128 names, the 20 most common of each state and decade. The measures were developed on them.
- *closed*: 216 more names, the 20 most common of men and of women in each state and capital. Read once, after the code was frozen.
- *later*: every other name with at least 2,000 people, 4,749 of them. Fetched last, to repeat the first result.

**Measure.** For each name, the gap in log share between a place and the rest of the country, against the slope of the name in the
rest of the country. A place that is ahead has more of the names that are rising and less of those that are falling. The ratio is
the lead in decades. The average gap of each name is removed first, so a lasting local taste does not count as a lead.

**Hypotheses, each with its limit:**

| | Claim | Confirmed if |
|---|---|---|
| H1 | the order of the states is real | known and closed names give the same order, Spearman ≥ 0.70; the later names again ≥ 0.70 |
| H2 | richer states lead | Spearman ≥ 0.50 between the lead and the income per person in 1991 |
| H3 | capitals lead the rest of their state | at least 19 of 26 |
| H4 | the leaders help to forecast the 2000s in other states | error at least 3% lower than with the state's own past and the country, and a 95% interval above zero |

A hypothesis that fails is reported as failed. There is no claim about causes.

**One change after the known names and before the closed ones.** The first version of the measure compared a place with the country a
decade before and a decade after. A lasting local taste can fool it, so the measure above replaced it. Both gave the same verdicts.
