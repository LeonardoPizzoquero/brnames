# brnames

**How first names travelled across Brazil.** The map of any name by state and decade of birth, and a study of which places pick up
names first.

[**Open the map**](https://brnames.leonardopizzoquero.dev) · [Português](README.pt-BR.md)

[![An Amazon boat with "your name" painted on its hull, on a river at dawn](web/public/card.png)](https://brnames.leonardopizzoquero.dev)

## What the study found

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

## The data

Counts by first name and decade of birth, without accents, from the open
[names service](https://servicodados.ibge.gov.br/api/docs/nomes?versao=2) of IBGE.

| File | Contents |
|---|---|
| `data/names.csv.gz` | 5,093 names by state |
| `data/country.csv.gz` | the same names in the whole country |
| `data/cities.csv.gz`, `data/cities.csv` | the 344 study names in 154 cities, and the cities |
| `data/states.csv` | states: capital, income per person in 1991, people by decade of birth |
| `data/study_names.csv` | the study names, their group and sex |
| `data/states.geojson` | borders of the states |

A missing row means "nobody, or too few to publish".

```python
from pathlib import Path
from brnames import NameTable

table = NameTable.load(Path("data/names.csv.gz"))
rio = table.places.index("RJ")
print(table.counts[table.names.index("GABRIEL"), rio])  # people by decade of birth
```

## Run it again

```bash
pip install -e .
brnames study                     # all the numbers above, in about half a minute
```

The site is in [`web/`](web): `npm install && npm run dev`. It reads 5,093 names from its own files and asks IBGE for the others.

## Sources and credits

Counts, population and borders: IBGE, 2010 census. Income: Atlas do Desenvolvimento Humano, through Ipeadata, weighted by the
population of each city in 1991. The list of names to ask for came from the
[genero-nomes](https://brasil.io/dataset/genero-nomes/nomes/) data set of Brasil.IO.

For the United States, see [the state-to-state study of baby names](https://pmc.ncbi.nlm.nih.gov/articles/PMC4491744).

## License

MIT for the code. The data belongs to its sources.
