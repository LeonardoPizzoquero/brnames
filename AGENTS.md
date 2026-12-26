# AGENTS.md

Guidance for AI coding agents (and humans) working **on** this repository. To **use** the data, read [`llms.txt`](llms.txt).

## Project in one paragraph

brnames shows how first names spread across Brazil. `data/` holds counts by name, place and decade of birth: the 2022 census for the
site, the 2010 census for the first study, and counts by year of birth (candidates in elections) for the take-offs.
`src/brnames` (Python) measures how many years each place is ahead of the rest of the country and runs the study. `web/` (React) is
the map of any name, at https://brnames.leonardopizzoquero.dev.

## Checks (all must pass before a commit)

| Where | Command |
|---|---|
| root | `pip install -e ".[dev]"`, then `ruff check . && ruff format --check . && mypy && pytest --cov` |
| `web/` | `npm ci`, then `npm run format:check && npm run lint && npm run typecheck && npm test && npm run build` |

On Windows, TypeScript cannot start from a very long path: use a short one.

## Layout

| Path | Contents |
|---|---|
| `src/brnames/table.py` | the table of counts, and its file format |
| `src/brnames/ibge.py` | reads the names service of IBGE |
| `src/brnames/lead.py` | the measure: years ahead of the rest of the country |
| `src/brnames/forecast.py`, `study.py` | the forecast test and the first study, `brnames study` |
| `src/brnames/takeoff.py`, `takeoff_study.py` | the year a name took off, and the second study, `brnames takeoff` |
| `src/brnames/cli.py` | the command; `brnames census` downloads the 2022 census again (about 15,000 requests) |
| `study/`, `study/takeoff/` | for each study, the rule, written before the data, and the results |
| `web/scripts/build-data.mjs` | turns `data/` and `study/results.json` into the files of the site |
| `web/scripts/prerender.mjs` | a page for each of the 500 most common names, and the sitemap |
| `web/src/story.ts` | what the page says about a name |
| `web/DESIGN.md` | look and principles of the site |

## Conventions

- **The studies are closed.** All the names have been read, so a new measure that does better on them proves nothing. A new claim needs
  a rule written first and data that nobody looked at.
- **Results are generated.** After a change in `src/`, run `brnames study`, `brnames takeoff` and `brnames takeoffs` with `--output`. Tests
  compare them with `study/results.json`, `study/takeoff/results.json` and `data/takeoffs.csv`.
- **Counts, never people.** The candidates' data has names and birth dates: only counts by first name and year may enter this repository.
- **Say what the data says.** People by where they *lived* in the year of the census. An event in the year of a take-off is a
  coincidence, not a cause. A zero is "none, or too few to publish". No causes.
- **The registries' portal is off limits.** It has a check against robots. `data/registry.json` comes from what Arpen-Brasil gives to the
  press each December: add a year by hand, from an article, and check the numbers against a second one.
- **Be kind to IBGE.** At most six requests at a time, and only for names that are not in the files.
- **Do not put the styles back in a file.** Right after a deployment, Cloudflare may answer a new file with the page itself.
  `web/scripts/page.mjs` keeps the styles inside the page and asks again for a script that did not arrive.
- English in code and documentation. The site is in Portuguese first; both languages have the same entries. `README.pt-BR.md`
  mirrors `README.md`. Conventional Commits.
