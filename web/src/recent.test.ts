import { describe, expect, it } from 'vitest';

import registry from './generated/registry.json';
import { bestPlace, boomOf, boomsOf, mostRegistered } from './recent.ts';

describe('the rankings of the civil registries', () => {
  it('have ten names for each sex, largest first, in every year', () => {
    expect(registry.map(({ year }) => year)).toEqual([2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]);
    for (const { girls, boys } of registry)
      for (const list of [girls, boys]) {
        const people = list.map(([, count]) => count as number);
        expect(new Set(list.map(([name]) => name)).size).toBe(10);
        expect(people).toEqual([...people].sort((a, b) => b - a));
      }
  });

  it('mark a name as new only between years that can be compared', () => {
    expect(mostRegistered(2016)).toBeNull();
    expect(mostRegistered(2020)!.boys.some(({ isNew }) => isNew)).toBe(false);
    const fresh = mostRegistered(2026)!.boys.filter(({ isNew }) => isNew);
    expect(fresh.map(({ name }) => name)).toEqual(['Benício', 'Levi']);
  });

  it('give the latest of the best places of a name', () => {
    expect(bestPlace('miguel')).toEqual({ year: 2026, place: 1, sex: 'boys' });
    expect(bestPlace('Cecilia')).toEqual({ year: 2026, place: 2, sex: 'girls' });
    expect(bestPlace('Maria')).toBeNull();
  });
});

describe('the take-offs by decade', () => {
  it('pick the decade that gained the most births, not the first one', () => {
    expect(boomOf('Valentina')).toMatchObject({ decade: 2010, ratio: 17 });
    expect(boomOf('Enzo')).toMatchObject({ decade: 2010 });
    expect(boomOf('José')).toBeNull();
  });

  it('list well-known names, the largest rise first', () => {
    const names = boomsOf(2005).map(({ name }) => name);
    expect(names.slice(0, 2)).toEqual(['KAUA', 'CAUA']);
    expect(boomsOf(2022).map(({ name }) => name)).toContain('GAEL');
    expect(boomsOf(1985)).toEqual([]);
  });
});
