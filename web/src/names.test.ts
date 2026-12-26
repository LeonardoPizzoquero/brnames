import { afterEach, describe, expect, it, vi } from 'vitest';

import brazil from './generated/brazil.json';
import { decadeIndex, displayName, loadCounts, normalizeName } from './names.ts';

const answer = (body: unknown) => Promise.resolve(new Response(JSON.stringify(body)));

describe('displayName', () => {
  it.each([
    ['  joão pedro ', 'João'],
    ['CONCEIÇÃO', 'Conceição'],
    ["d'ávila", 'Dávila'],
    ['jose\u0301', 'José'],
    ['42', ''],
  ])('%s becomes %s', (text, name) => expect(displayName(text)).toBe(name));
});

describe('normalizeName', () => {
  it.each([
    ['josé', 'JOSE'],
    ['  João Pedro ', 'JOAO'],
    ["d'ávila", 'DAVILA'],
    ['Conceição', 'CONCEICAO'],
    ['123', ''],
    ['', ''],
  ])('%s becomes %s', (text, name) => expect(normalizeName(text)).toBe(name));
});

describe('decadeIndex', () => {
  it.each([
    ['1930[', 0],
    ['[1930,1940[', 1],
    ['[2000,2010[', 8],
  ])('%s is %i', (period, index) => expect(decadeIndex(period)).toBe(index));
});

describe('loadCounts', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('reads a common name from the site alone', async () => {
    const rows = brazil.states.map((_, i) => (i === 0 ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : 0));
    const fetch = vi.fn(() => answer({ GABRIEL: { country: [9, 9, 9, 9, 9, 9, 9, 9, 99], states: rows } }));
    vi.stubGlobal('fetch', fetch);
    const counts = await loadCounts('GABRIEL');
    expect(counts?.country[8]).toBe(99);
    expect(fetch).toHaveBeenCalledExactlyOnceWith('/names/ga.json', expect.anything());
    expect(counts?.states[0]?.[8]).toBe(9);
    expect(counts?.states[1]).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0]);
  });

  it('asks IBGE for a rare name, one state at a time', async () => {
    const fetch = vi.fn((url: string) => {
      if (url.startsWith('/names/')) return answer({});
      return answer([{ res: [{ periodo: '[1990,2000[', frequencia: url.includes('=33') ? 21 : 1 }] }]);
    });
    vi.stubGlobal('fetch', fetch);
    const counts = await loadCounts('GAZILDA');
    expect(fetch).toHaveBeenCalledTimes(2 + brazil.states.length);
    expect(counts?.states[brazil.states.findIndex((state) => state.id === 'RJ')]?.[7]).toBe(21);
  });

  it('says so when the census does not publish the name', async () => {
    vi.stubGlobal('fetch', (url: string) => answer(url.startsWith('/names/') ? {} : []));
    expect(await loadCounts('GAXYZ')).toBeNull();
  });

  it('fails when the service fails', async () => {
    vi.stubGlobal('fetch', () => Promise.resolve(new Response('', { status: 503 })));
    await expect(loadCounts('GABRIEL')).rejects.toThrow('503');
  });
});
