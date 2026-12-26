import brazil from './generated/brazil.json';
import shards from './generated/shards.json';

/** People by decade of birth. */
export interface Counts {
  /** More than the sum of the states, because IBGE hides small counts. */
  country: number[];
  /** In the order of `brazil.states`. */
  states: number[][];
}

export const DECADES = [1920, 1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000] as const;

const IBGE = 'https://servicodados.ibge.gov.br/api/v2/censos/nomes/';
const AT_ONCE = 6;

const LONGEST = 24;

/** The first name as people write it: `joão pedro` becomes `João`. Empty when there is no letter. */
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

interface IbgeAnswer {
  res: { periodo: string; frequencia: number }[];
}

/** "1930[" is everyone born before 1930; "[1930,1940[" is the 1930s. */
export function decadeIndex(period: string): number {
  return period.startsWith('[') ? DECADES.indexOf(Number(period.slice(1, 5)) as (typeof DECADES)[number]) : 0;
}

async function askIbge(name: string, place: string, signal?: AbortSignal): Promise<number[]> {
  const response = await fetch(`${IBGE}${name}${place}`, { signal });
  if (!response.ok) throw new Error(`IBGE answered ${response.status}`);
  const [block] = (await response.json()) as IbgeAnswer[];
  const counts = DECADES.map(() => 0);
  for (const { periodo, frequencia } of block?.res ?? []) counts[decadeIndex(periodo)] = frequencia;
  return counts;
}

async function fromIbge(name: string, signal?: AbortSignal): Promise<Counts | null> {
  const country = await askIbge(name, '', signal);
  if (country.every((count) => count === 0)) return null;
  const states: number[][] = brazil.states.map(() => []);
  const waiting = brazil.states.map((state, i) => ({ code: state.code, i }));
  const worker = async () => {
    for (let next = waiting.shift(); next; next = waiting.shift()) {
      states[next.i] = await askIbge(name, `?localidade=${next.code}`, signal);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  return { country, states };
}

/** Counts of a name, or null when the census has too few people with it. */
export async function loadCounts(name: string, signal?: AbortSignal): Promise<Counts | null> {
  const key = name.slice(0, 2).toLowerCase();
  if (shards.includes(key)) {
    const response = await fetch(`/names/${key}.json`, { signal });
    if (!response.ok) throw new Error(`names answered ${response.status}`);
    const shard = (await response.json()) as Record<string, { country: number[]; states: (number[] | 0)[] }>;
    const found = shard[name];
    if (found) return { ...found, states: found.states.map((row) => row || DECADES.map(() => 0)) };
  }
  return fromIbge(name, signal);
}
