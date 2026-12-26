import brazil from './generated/brazil.json';
import shards from './generated/shards.json';
import spellings from './generated/spellings.json';

/** People by decade of birth. */
export interface Counts {
  /** More than the sum of the states, because IBGE hides small counts. */
  country: number[];
  /** Everyone with the name, also in the decades with too few people to publish. */
  total: number;
  /** In the order of `brazil.states`. */
  states: number[][];
}

/** 1930 is everyone born before 1940, and 2020 goes up to July 2022. */
export const DECADES = [1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020] as const;

const IBGE = 'https://servicodados.ibge.gov.br/api/v3/nomes/2022/nome/';
const AT_ONCE = 6;

const LONGEST = 24;

/** The first name as it was typed: `joão pedro` becomes `João`. Empty when there is no letter. */
export function displayName(text: string): string {
  const [first = ''] = text.trim().split(/\s+/);
  const letters = first
    .normalize('NFC')
    .replace(/[^a-zA-ZÀ-ÖØ-öø-ÿ]/g, '')
    .slice(0, LONGEST)
    .toLowerCase();
  return letters.charAt(0).toUpperCase() + letters.slice(1);
}

/** The first name as IBGE writes it: capitals, no accents. */
export function normalizeName(text: string): string {
  return displayName(text)
    .normalize('NFD')
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase();
}

/** The usual accents of a name written without them: `Joao` becomes `João`. */
export function withAccents(name: string): string {
  return (spellings as Record<string, string>)[normalizeName(name)] ?? name;
}

interface IbgeAnswer {
  frequencia: number;
  /** One object per decade, such as `{ "2010": 248289 }`. */
  decadas: Record<string, number>[];
}

/** People by decade, or null when the census publishes nothing for the name in the place. */
async function askIbge(
  name: string,
  place: string,
  signal?: AbortSignal,
): Promise<{ total: number; people: number[] } | null> {
  const response = await fetch(`${IBGE}${name.toLowerCase()}${place}`, { signal });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`IBGE answered ${response.status}`);
  const { decadas, frequencia } = (await response.json()) as IbgeAnswer;
  const byDecade = Object.assign({}, ...decadas) as Record<string, number>;
  return { total: frequencia, people: DECADES.map((decade) => byDecade[decade] ?? 0) };
}

async function fromIbge(name: string, signal?: AbortSignal): Promise<Counts | null> {
  const country = await askIbge(name, '', signal);
  if (!country) return null;
  const states: number[][] = brazil.states.map(() => []);
  const waiting = brazil.states.map((state, i) => ({ code: state.code, i }));
  const worker = async () => {
    for (let next = waiting.shift(); next; next = waiting.shift()) {
      states[next.i] = (await askIbge(name, `?localidade=${next.code}`, signal))?.people ?? DECADES.map(() => 0);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  return { country: country.people, total: country.total, states };
}

/** Counts of a name, or null when the census has too few people with it. */
export async function loadCounts(name: string, signal?: AbortSignal): Promise<Counts | null> {
  const key = name.slice(0, 2).toLowerCase();
  if (shards.includes(key)) {
    const response = await fetch(`/names/${key}.json`, { signal });
    if (!response.ok) throw new Error(`names answered ${response.status}`);
    const shard = (await response.json()) as Record<
      string,
      { country: number[]; total: number; states: (number[] | 0)[] }
    >;
    const found = shard[name];
    if (found) return { ...found, states: found.states.map((row) => row || DECADES.map(() => 0)) };
  }
  return fromIbge(name, signal);
}
