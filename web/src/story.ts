import brazil from './generated/brazil.json';
import { DECADES, type Counts } from './names.ts';

const ENOUGH_PEOPLE = 40;
const EARLY_PART_OF_PEAK = 0.25;

export interface Story {
  /** People with the name in the census. */
  people: number;
  /** People with the name among each 1,000 people of the state born in the decade. */
  perThousand: number[][];
  national: number[];
  peak: number;
  /** The peak is the last decade: the name may still be growing. */
  rising: boolean;
  /** The decade in which the name took off, with the states where it was already most common. */
  start: { decade: number; states: string[] } | null;
  /** The states where the name is most common in its peak decade. */
  strongest: string[];
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

function topStates(counts: Counts, perThousand: number[][], decade: number, howMany: number): string[] {
  return brazil.states
    .map((state, i) => ({ id: state.id, people: counts.states[i]![decade]!, share: perThousand[i]![decade]! }))
    .filter((state) => state.people >= ENOUGH_PEOPLE)
    .sort((a, b) => b.share - a.share)
    .slice(0, howMany)
    .map((state) => state.id);
}

export function tellStory(counts: Counts): Story {
  const perThousand = counts.states.map((row, i) =>
    row.map((count, d) => (1000 * count) / brazil.states[i]!.people[d]!),
  );
  const national = DECADES.map(
    (_, d) => (1000 * counts.country[d]!) / sum(brazil.states.map((state) => state.people[d]!)),
  );
  const peak = national.indexOf(Math.max(...national));
  const takeOff = national.findIndex((share) => share >= EARLY_PART_OF_PEAK * national[peak]!);
  // A name that was already common in the first decade has no take-off to show.
  const early = takeOff > 0 && takeOff < peak ? topStates(counts, perThousand, takeOff, 3) : [];
  return {
    people: counts.total,
    perThousand,
    national,
    peak,
    rising: peak === DECADES.length - 1,
    start: early.length ? { decade: takeOff, states: early } : null,
    strongest: topStates(counts, perThousand, peak, 3),
  };
}
