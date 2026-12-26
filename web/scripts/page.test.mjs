import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { replaceOnce, selfContained } from './page.mjs';

const html = `<head>
    <script type="module" crossorigin src="/assets/index-1.js"></script>
    <link rel="stylesheet" crossorigin href="/assets/index-1.css">
  </head>`;

describe('selfContained', () => {
  const page = selfContained(html, (path) => (path === '/assets/index-1.css' ? "a{content:'$&'}" : ''));

  it('puts the styles inside the page, as they are', () => {
    expect(page).toContain("<style>a{content:'$&'}</style>");
    expect(page).not.toContain('stylesheet');
  });

  it('listens for a failed script before the script', () => {
    expect(page.indexOf('addEventListener')).toBeGreaterThan(0);
    expect(page.indexOf('addEventListener')).toBeLessThan(page.indexOf('type="module"'));
  });

  it('fails when the build changes shape', () => {
    expect(() => selfContained('<head></head>', () => '')).toThrow('stylesheet');
  });
});

describe('the reload after a failed script', () => {
  const code = selfContained(html, () => '').match(/<script>([^]*?)<\/script>/)[1];
  const reload = vi.fn();
  const marks = new Map();
  let fail;

  /** Runs the code of the page as a new visit in the same tab. */
  const open = () => {
    const storage = { getItem: (key) => marks.get(key) ?? null, setItem: (key, value) => marks.set(key, value) };
    const listen = (_event, listener) => (fail = listener);
    new Function('addEventListener', 'sessionStorage', 'location', code)(listen, storage, { reload });
  };

  beforeEach(() => {
    vi.useFakeTimers();
    marks.clear();
    reload.mockClear();
  });
  afterEach(() => vi.useRealTimers());

  it('happens once per tab for the script of the app', () => {
    for (let visit = 0; visit < 3; visit++) {
      open();
      fail({ target: { tagName: 'SCRIPT', type: 'module' } });
      vi.runAllTimers();
    }
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('never happens for a blocked visit counter', () => {
    open();
    fail({ target: { tagName: 'SCRIPT', type: '' } });
    vi.runAllTimers();
    expect(reload).not.toHaveBeenCalled();
  });
});

describe('replaceOnce', () => {
  it('refuses a text that is missing or repeated', () => {
    expect(replaceOnce('abc', 'b', 'x')).toBe('axc');
    expect(() => replaceOnce('abc', 'z', 'x')).toThrow('exactly one');
    expect(() => replaceOnce('abb', 'b', 'x')).toThrow('exactly one');
  });
});
