import { describe, expect, it } from 'vitest';

import { diverging, sequential } from './color.ts';
import brazil from './generated/brazil.json';
import { fitLettering } from './lettering.ts';
import { formatShare, inPortuguese, texts } from './i18n.ts';
import { readRoute, writeRoute } from './route.ts';
import { tellStory } from './story.ts';

/** Everyone has the name at the same rate, except where `special` says otherwise. */
const counts = (rate: number[], special: Record<string, number> = {}) => {
  const states = brazil.states.map((state) =>
    rate.map((share, d) => Math.round(share * state.people[d]! * (special[state.id] ?? 1))),
  );
  const country = rate.map((_, d) => states.reduce((sum, row) => sum + row[d]!, 0));
  return { country, total: country.reduce((sum, people) => sum + people, 0), states };
};

describe('tellStory', () => {
  const rising = [0, 0, 0, 0, 0.001, 0.004, 0.01, 0.02, 0.012, 0.01];

  it('finds the peak and the states where the name is most common', () => {
    const story = tellStory(counts(rising, { BA: 3, RS: 2, AC: 1.5 }));
    expect(story.peak).toBe(7);
    expect(story.strongest).toEqual(['BA', 'RS', 'AC']);
    expect(story.perThousand[0]![7]).toBeCloseTo(20, 1);
  });

  it('finds the decade in which the name took off', () => {
    expect(tellStory(counts(rising, { RJ: 4 })).start).toMatchObject({
      decade: 6,
      states: ['RJ', expect.anything(), expect.anything()],
    });
  });

  it('knows when a name was still growing in the last decade', () => {
    expect(tellStory(counts(rising)).rising).toBe(false);
    expect(tellStory(counts([0, 0, 0, 0, 0, 0, 0.001, 0.002, 0.008, 0.02])).rising).toBe(true);
  });

  it('counts people that the states hide', () => {
    const hidden = {
      country: [0, 0, 0, 0, 0, 0, 0, 25, 0, 0],
      total: 31,
      states: brazil.states.map(() => [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
    };
    expect(tellStory(hidden)).toMatchObject({ people: 31, peak: 7, start: null });
  });

  it('has no take-off for a name that was common from the first decade', () => {
    expect(tellStory(counts([0.05, 0.05, 0.04, 0.03, 0.02, 0.01, 0.01, 0.01, 0.01, 0.01])).start).toBeNull();
  });

  it('does not name states with a handful of people', () => {
    const few = brazil.states.map(() => [0, 0, 0, 0, 0, 0, 0, 12, 0, 0]);
    expect(tellStory({ country: few[0]!.map((n) => n * 27), total: 324, states: few }).strongest).toEqual([]);
  });
});

describe('texts', () => {
  it('gives each state its article in Portuguese', () => {
    expect(inPortuguese(['RJ', 'BA', 'SP'])).toBe('no Rio de Janeiro, na Bahia e em São Paulo');
    expect(inPortuguese(['PB'])).toBe('na Paraíba');
  });

  it.each([
    [21.4, '21'],
    [3.26, '3,3'],
    [0.126, '0,13'],
    [0.3, '0,30'],
    [0.004, '< 0,01'],
    [0, '0'],
  ])('writes %d as %s', (value, text) => expect(formatShare(value, 'pt-BR')).toBe(text));

  it('covers the same entries in both languages', () => {
    expect(Object.keys(texts.en)).toEqual(Object.keys(texts.pt));
  });
});

describe('route', () => {
  it.each(['/', '/nome/gabriel', '/nome/gabriel?lang=en', '/nome/jo%C3%A3o', '/?lang=en'])(
    '%s survives a round trip',
    (path) => {
      const url = new URL(path, 'https://example.com');
      expect(writeRoute(readRoute(url))).toBe(path);
    },
  );

  it.each(['/nome/', '/other/gabriel', '/nome/%E0%A4%A'])('%s has no name', (path) => {
    expect(readRoute(new URL(path, 'https://example.com')).name).toBe('');
  });
});

describe('colours', () => {
  it('keeps the label readable at both ends', () => {
    expect(sequential(0).ink).toBe('#10272f');
    expect(sequential(1).ink).toBe('#ffffff');
    expect(diverging(-1).ink).toBe('#ffffff');
    expect(diverging(0)).toEqual({ fill: 'rgb(239 239 239)', ink: '#10272f' });
  });

  it('accepts values out of range', () => expect(sequential(7)).toEqual(sequential(1)));
});

describe('fitLettering', () => {
  it('uses the largest size for a short name', () => expect(fitLettering('ANA', 650, 98)).toBe(98));

  it('makes a long name smaller, whatever its accents', () => {
    expect(fitLettering('MAXIMILIANO', 650, 98)).toBeLessThan(80);
    expect(fitLettering('CONCEIÇÃO', 650, 98)).toBe(fitLettering('CONCEICAO', 650, 98));
  });
});
