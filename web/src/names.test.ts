import { afterEach, describe, expect, it, vi } from 'vitest';

import brazil from './generated/brazil.json';
import { displayName, loadCounts, normalizeName, withAccents } from './names.ts';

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

describe('withAccents', () => {
  it.each([
    ['Joao', 'João'],
    ['Enzo', 'Enzo'],
  ])('%s becomes %s', (name, written) => expect(withAccents(name)).toBe(written));
});

describe('loadCounts', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('reads a common name from the site alone', async () => {
    const people = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const rows = brazil.states.map((_, i) => (i === 0 ? people : 0));
    const fetch = vi.fn(() => answer({ GABRIEL: { country: people, total: 60, states: rows } }));
    vi.stubGlobal('fetch', fetch);
    const counts = await loadCounts('GABRIEL');
    expect(counts?.total).toBe(60);
    expect(fetch).toHaveBeenCalledExactlyOnceWith('/names/ga.json', expect.anything());
    expect(counts?.states[0]?.[9]).toBe(10);
    expect(counts?.states[1]).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  });

  it('asks IBGE for a rare name, one state at a time', async () => {
    const fetch = vi.fn((url: string) => {
      if (url.startsWith('/names/')) return answer({});
      if (url.endsWith('=11')) return Promise.resolve(new Response('', { status: 404 }));
      return answer({ frequencia: 90, decadas: [{ '1990': url.includes('=33') ? 21 : 1 }, { '2020': 4 }] });
    });
    vi.stubGlobal('fetch', fetch);
    const counts = await loadCounts('GAZILDA');
    const of = (id: string) => counts?.states[brazil.states.findIndex((state) => state.id === id)];
    expect(fetch).toHaveBeenCalledTimes(2 + brazil.states.length);
    expect(counts?.total).toBe(90);
    expect(of('RJ')).toEqual([0, 0, 0, 0, 0, 0, 21, 0, 0, 4]);
    expect(of('RO')).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  });

  it('says so when the census does not publish the name', async () => {
    vi.stubGlobal('fetch', (url: string) =>
      url.startsWith('/names/') ? answer({}) : Promise.resolve(new Response('', { status: 404 })),
    );
    expect(await loadCounts('GAXYZ')).toBeNull();
  });

  it('fails when the service fails', async () => {
    vi.stubGlobal('fetch', () => Promise.resolve(new Response('', { status: 503 })));
    await expect(loadCounts('GABRIEL')).rejects.toThrow('503');
  });
});
