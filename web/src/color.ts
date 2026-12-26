type Rgb = [number, number, number];

const RIVER: Rgb[] = [
  [204, 224, 231],
  [116, 170, 187],
  [11, 74, 102],
];
const BEHIND: Rgb = [186, 38, 40];
const MIDDLE: Rgb = [239, 239, 239];
const AHEAD: Rgb = [11, 74, 102];

const mix = (from: Rgb, to: Rgb, part: number): Rgb =>
  from.map((value, i) => Math.round(value + (to[i]! - value) * part)) as Rgb;
const css = (color: Rgb) => `rgb(${color.join(' ')})`;
const clamp = (value: number) => Math.min(1, Math.max(0, value));

function luminance(color: Rgb): number {
  const [r, g, b] = color.map((value) => {
    const part = value / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Above this luminance, dark ink reads better than white. */
const EVEN_CONTRAST = 0.217;

export interface Paint {
  fill: string;
  ink: string;
}

const paint = (color: Rgb): Paint => ({
  fill: css(color),
  ink: luminance(color) > EVEN_CONTRAST ? '#10272f' : '#ffffff',
});

/** Light to dark, `part` from 0 to 1. */
export function sequential(part: number): Paint {
  const place = clamp(part) * (RIVER.length - 1);
  const step = Math.min(RIVER.length - 2, Math.floor(place));
  return paint(mix(RIVER[step]!, RIVER[step + 1]!, place - step));
}

/** Red below zero, blue above, grey at zero. `part` from -1 to 1. */
export function diverging(part: number): Paint {
  return paint(mix(MIDDLE, part < 0 ? BEHIND : AHEAD, clamp(Math.abs(part))));
}
