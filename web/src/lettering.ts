/** Width of each capital of Alfa Slab One, in parts of the font size. Accents do not change it. */
// prettier-ignore
const WIDTHS: Record<string, number> = {
  A: 0.81, B: 0.78, C: 0.72, D: 0.8, E: 0.71, F: 0.63, G: 0.78, H: 0.84, I: 0.42, J: 0.67, K: 0.83, L: 0.65, M: 1.14,
  N: 0.94, O: 0.79, P: 0.74, Q: 0.81, R: 0.8, S: 0.67, T: 0.78, U: 0.78, V: 0.79, W: 1.21, X: 0.8, Y: 0.78, Z: 0.69,
  ' ': 0.3,
};

const WIDEST = 1.21;

/** The largest font size, up to `largest`, at which the text fits in `width`. */
export function fitLettering(text: string, width: number, largest: number): number {
  const letters = text.normalize('NFD').replace(/\p{Mark}/gu, '');
  const parts = [...letters].reduce((sum, letter) => sum + (WIDTHS[letter] ?? WIDEST), 0);
  return parts ? Math.min(largest, Math.floor(width / parts)) : largest;
}
