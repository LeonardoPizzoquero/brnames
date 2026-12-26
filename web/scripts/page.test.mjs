import { describe, expect, it } from 'vitest';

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

describe('replaceOnce', () => {
  it('refuses a text that is missing or repeated', () => {
    expect(replaceOnce('abc', 'b', 'x')).toBe('axc');
    expect(() => replaceOnce('abc', 'z', 'x')).toThrow('exactly one');
    expect(() => replaceOnce('abb', 'b', 'x')).toThrow('exactly one');
  });
});
