import type { Paint } from './color.ts';
import brazil from './generated/brazil.json';

const WIDTH = 1080;
const HEIGHT = 1350;
const SERIF = '"Alfa Slab One"';
const SANS = '"Schibsted Grotesk Variable", sans-serif';

export interface PictureText {
  name: string;
  line: string;
  address: string;
}

/** The map as a PNG with the proportions of a phone post. */
export async function drawPicture(paints: Paint[], text: PictureText): Promise<Blob> {
  await Promise.all([document.fonts.load(`100px ${SERIF}`), document.fonts.load(`40px ${SANS}`)]);
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const pen = canvas.getContext('2d');
  if (!pen) throw new Error('no canvas');

  pen.fillStyle = '#ffffff';
  pen.fillRect(0, 0, WIDTH, HEIGHT);
  let size = 190;
  do {
    size -= 4;
    pen.font = `${size}px ${SERIF}`;
  } while (pen.measureText(text.name).width > WIDTH - 130);
  const base = 90 + size * 0.75;
  pen.fillStyle = '#ffc01f';
  pen.fillText(text.name, 60 + size * 0.045, base + size * 0.045);
  const letters = pen.createLinearGradient(0, base - size * 0.72, 0, base);
  for (const [stop, color] of [
    [0, '#d3222a'],
    [0.5, '#d3222a'],
    [0.5, '#0b4a66'],
    [1, '#0b4a66'],
  ] as const) {
    letters.addColorStop(stop, color);
  }
  pen.fillStyle = letters;
  pen.fillText(text.name, 60, base);
  pen.fillStyle = '#10272f';
  pen.font = `500 36px ${SANS}`;
  pen.fillText(text.line, 60, base + 74);

  const scale = Math.min(900 / brazil.width, (HEIGHT - base - 220) / brazil.height);
  pen.save();
  pen.translate((WIDTH - brazil.width * scale) / 2, base + 120);
  pen.scale(scale, scale);
  pen.strokeStyle = '#ffffff';
  pen.lineWidth = 2.5;
  brazil.states.forEach((state, i) => {
    const shape = new Path2D(state.path);
    pen.fillStyle = paints[i]!.fill;
    pen.fill(shape);
    pen.stroke(shape);
  });
  pen.restore();
  pen.font = `500 30px ${SANS}`;
  pen.fillStyle = '#10272f';
  pen.fillText(text.address, 60, HEIGHT - 56);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('no picture'))), 'image/png');
  });
}
