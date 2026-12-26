import { describe, expect, it } from 'vitest';

import { toPaths } from './geometry.mjs';

const square = (x, y, size) => [
  [
    [x, y],
    [x + size, y],
    [x + size, y + size],
    [x, y + size],
  ],
];

describe('toPaths', () => {
  const drawn = toPaths([
    { geometry: { type: 'Polygon', coordinates: square(0, 0, 10) } },
    { geometry: { type: 'MultiPolygon', coordinates: [square(10, 0, 1), square(12, 0, 8)] } },
  ]);

  it('fills the width and puts north on top', () => {
    expect(drawn.width).toBe(1000);
    expect(drawn.shapes[0].path.startsWith('M4 ')).toBe(true);
    expect(Math.max(...drawn.shapes[0].path.match(/[\d.]+/g).map(Number))).toBeLessThanOrEqual(1000);
  });

  it('labels the largest part', () => {
    expect(drawn.shapes[1].center[0]).toBeGreaterThan(780);
    expect(drawn.shapes[1].path.match(/M/g)).toHaveLength(2);
  });
});
