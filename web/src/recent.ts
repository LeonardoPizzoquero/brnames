import booms from './generated/booms.json';
import registry from './generated/registry.json';
import { normalizeName } from './names.ts';

export const LAST_YEAR = Math.max(...registry.map(({ year }) => year));

export interface Ranked {
  name: string;
  people: number;
  /** Not among the ten names of the year before. */
  isNew: boolean;
}

type Sex = 'girls' | 'boys';

/** Before 2020 the registries changed what they counted, so a name may be new only on paper. */
const FIRST_COMPARABLE = 2020;
/** The counts of 2019 do not agree with the years around it. */
const ODD_YEAR = 2019;

/** The ten names that the civil registries registered most in a year, for each sex. */
export function mostRegistered(year: number): Record<Sex, Ranked[]> | null {
  const found = registry.find((entry) => entry.year === year);
  if (!found) return null;
  const before = year > FIRST_COMPARABLE ? registry.find((entry) => entry.year === year - 1) : undefined;
  const list = (sex: Sex) =>
    (found[sex] as [string, number][]).map(([name, people]) => ({
      name,
      people,
      isNew: before !== undefined && !before[sex].some(([other]) => other === name),
    }));
  return { girls: list('girls'), boys: list('boys') };
}

/** The best place of a name in the rankings, the latest one if it was there more than once. */
export function bestPlace(name: string): { year: number; place: number; sex: Sex } | null {
  let best: { year: number; place: number; sex: Sex } | null = null;
  for (const { year, ...lists } of registry) {
    if (year === ODD_YEAR) continue;
    for (const sex of ['girls', 'boys'] as const) {
      const place =
        1 +
        lists[sex].findIndex(
          ([other]) => !`${other}`.includes(' ') && normalizeName(`${other}`) === normalizeName(name),
        );
      if (place > 0 && (best === null || place <= best.place)) best = { year, place, sex };
    }
  }
  return best;
}

export interface Boom {
  name: string;
  /** First year of the decade. */
  decade: number;
  /** How many times as common as in the decade before. */
  ratio: number;
  /** How many more in every thousand births. */
  gain: number;
  people: number;
}

/** The decade from 2000 on that gained the most births with the name, among those in which it became at least three times as common. */
export function boomOf(name: string): Boom | null {
  return booms
    .filter((boom) => boom.name === normalizeName(name))
    .reduce<Boom | null>((best, boom) => (best && best.gain >= boom.gain ? best : boom), null);
}

const SHOWN = 12;
const WELL_KNOWN = 20_000;
const WELL_KNOWN_NOW = 10_000; // the census saw less than three years of the 2020s

/** The names that rose most in the decade of a year, among those that many people have. */
export function boomsOf(year: number): Boom[] {
  const decade = year - (year % 10);
  const least = decade === 2020 ? WELL_KNOWN_NOW : WELL_KNOWN;
  return booms.filter((boom) => boom.decade === decade && boom.people >= least).slice(0, SHOWN);
}
