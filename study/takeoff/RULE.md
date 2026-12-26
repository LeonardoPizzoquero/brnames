# Do names take off with telenovelas and World Cups?

Written on 26 December 2026, before the list of events was built and before any name outside a quick first look was read. The code was
then frozen, and the other names were read once. The numbers are in [`results.json`](results.json).

**Data.** 2,315,029 candidates in the Brazilian elections of 2000 to 2024 (TSE), one per name and birth date, counted by first name and
year of birth. Only the counts are here (`data/years.csv.gz`), for names with at least 40 people.

**Events, from a source and not from memory** (`data/events.json`): characters of 181 telenovelas of TV Globo from 1965 to 1994, in the
order of the cast list, and the Brazilian squads of the World Cups of 1950 to 1994. Source: Wikipedia.

**Known names.** The 74 names of the first look (`known.txt`) take no part in the test.

**Measure.** How much faster the log share of a name rises in the year of the event and the next one than two years earlier. A steady
rise gives zero. The same names in years far from any event of theirs are the comparison.

| | Claim | Confirmed if | Result |
|---|---|---|---|
| T1 | names of leading characters jump | at least +0.15 (16%), 95% interval above zero | +0.10 (11%), from 0.01 to 0.21: **not confirmed** |
| T2 | names of World Cup players jump | the same | +0.11 (12%), from 0.01 to 0.23: **not confirmed** |
| T3 | leading characters jump more than minor ones | interval above zero | +0.08, from −0.03 to 0.20: **not confirmed** |
| T4 | the 100 largest jumps coincide with events | at least twice as often as with shuffled years, p < 0.01 | 21 against 8, p = 0.001: **confirmed** |

So the average character or player barely moves a name, if at all, but the names that explode often do so with one. A coincidence is not
a cause: a telenovela may choose a name that was already coming into fashion.

**Are candidates like everyone else?** The change of a name from one decade to the next is almost the same among candidates and in the
2010 census: correlation 0.95 over 4,012 changes.
