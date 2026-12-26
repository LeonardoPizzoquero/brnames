# brnames

**How first names travelled across Brazil.** The map of any name by state and decade of birth, up to 2022, the year in which names took
off, and two studies: which places pick up names first, and whether telenovelas and World Cups make names.

[**Open the map**](https://brnames.leonardopizzoquero.dev) · [Português](README.pt-BR.md)

[![An Amazon boat with "your name" painted on its hull, on a river at dawn](web/public/card.png)](https://brnames.leonardopizzoquero.dev)

## Where names arrive first

Rio de Janeiro picks up names about 2.6 years before the rest of the country, and Rondônia 4.6 years after. The rule was
[written before the data was fetched](study/RULE.md), and the 216 names that decided were read once.

| Hypothesis | Result | |
|---|---|---|
| The order of the states is real | **confirmed** | rank correlation 0.91 with the names used to develop the measure, 0.89 with 4,749 other names |
| Capitals pick up names before the rest of their state | **confirmed** | 25 of the 25 that could be measured |
| Richer states lead | not confirmed | rank correlation 0.32; the limit was 0.50 |
| Knowing the leaders improves forecasts for the other states | not confirmed | error 1.8% lower, 95% interval from −4.6% to 7.9% |

Years ahead of the rest of the country (closed names):

| First | | Last | |
|---|---|---|---|
| Rio de Janeiro | +2.6 | Rondônia | −4.6 |
| Federal District | +2.0 | Mato Grosso | −3.5 |
| São Paulo | +0.8 | Tocantins | −3.2 |
| Minas Gerais | +0.5 | Acre | −3.1 |
| Espírito Santo | +0.5 | Piauí | −2.7 |

All the states, and 154 cities, are in [`study/results.json`](study/results.json).

### Limits

- The census says where people **lived in 2010**, not where they were born. Migration blurs the order.
- Only people alive in 2010 are counted, so older decades are thinner.
- IBGE hides small counts, and publishes decades, not years. The lead in years is an estimate from decades.
- The study describes an order. It does not say why it exists, nor that one state copies another.

## The year a name took off

IBGE publishes decades. The birth dates of 2.3 million candidates in elections (TSE) give years, and some names explode in a single one:
Amarildo in 1962, when he replaced Pelé and Brazil won the World Cup, and Édipo in 1987, with the telenovela *Mandala*.

Among the 100 largest jumps, 21 coincide with a character or a player of [a list made beforehand](study/takeoff/RULE.md), against 8 by
chance. The average character or player moves a name little: about 11%, below the limit written before the test. The site shows the
coincidence and says that it may be one.

## The data

Counts by first name and decade of birth, without accents, from the open names service of IBGE. The site shows the 2022 census. The first
study was written and tested on the 2010 census.

| File | Contents |
|---|---|
| `data/names_2022.csv.gz` | 5,117 names by state, 2022 census: every name with at least 2,000 people |
| `data/country_2022.csv.gz`, `data/totals_2022.csv` | the same names in the whole country |
| `data/people_2022.csv` | everyone by state and decade of birth, 2022 census |
| `data/names.csv.gz`, `data/country.csv.gz` | 5,093 names, 2010 census |
| `data/years.csv.gz` | 3,522 names by year of birth, among candidates in elections from 2000 to 2024, as in the study |
| `data/births.csv.gz` | the same with the 2026 elections and births up to 2002, for the site |
| `data/takeoffs.csv` | the 365 clear take-offs from 1945 to 2001, with the event that coincides, if any |
| `data/events.json` | characters of 181 telenovelas and 12 World Cup squads |
| `data/events_recent.json` | the same from 1995 to 2001, for the site |
| `data/registry.json` | the ten names most registered for girls and boys, each year from 2017 to 2026, by Arpen-Brasil, with the article of each year |
| `data/spellings.csv` | the usual accents of 805 names |
| `data/cities.csv.gz`, `data/cities.csv` | the 344 study names in 154 cities, and the cities |
| `data/states.csv` | states: capital, income per person in 1991, people by decade of birth |
| `data/study_names.csv` | the study names, their group and sex |
| `data/states.geojson` | borders of the states |

A missing row means "nobody, or too few to publish".

```python
from pathlib import Path
from brnames import NameTable

table = NameTable.load(Path("data/names_2022.csv.gz"))
rio = table.places.index("RJ")
print(dict(zip(table.decades, table.counts[table.names.index("ENZO"), rio])))
```

## Run it again

```bash
pip install -e .
brnames study                     # where names arrive first, in about half a minute
brnames takeoff                   # telenovelas and World Cups, in a few seconds
```

The site is in [`web/`](web): `npm install && npm run dev`. It reads 5,117 names from its own files and asks IBGE for the others.

## Sources and credits

Counts and population: IBGE, 2010 and 2022 censuses; borders: IBGE. Years of birth: candidates in elections, open data of TSE; only counts
by name and year are here. Telenovelas and squads: Wikipedia, CC BY-SA 4.0. Income: Atlas do Desenvolvimento Humano, through Ipeadata, weighted by the
population of each city in 1991. The list of names to ask for came from the
[genero-nomes](https://brasil.io/dataset/genero-nomes/nomes/) data set of Brasil.IO.

For the United States, see [the state-to-state study of baby names](https://pmc.ncbi.nlm.nih.gov/articles/PMC4491744).

## License

MIT for the code. The data belongs to its sources.
