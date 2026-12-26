import takeoffs from './generated/takeoffs.json';
import type { Texts } from './i18n.ts';
import { normalizeName } from './names.ts';

const WIDTH = 400;
const HEIGHT = 90;

/** The year in which a name suddenly became common, for the names that have one. */
export default function TakeOff({ name, t }: { name: string; t: Texts }) {
  const found = takeoffs.names.find((takeoff) => takeoff.name === normalizeName(name));
  if (!found) return null;
  const { first, last } = takeoffs;
  const top = Math.max(...found.curve);
  const x = (year: number) => ((year - first) / (last - first)) * WIDTH;
  const line = found.curve.map((share, i) => `${x(first + i).toFixed(1)} ${(HEIGHT * (1 - share / top)).toFixed(1)}`);
  const times = found.ratio.toLocaleString(t.locale, { maximumFractionDigits: found.ratio < 10 ? 1 : 0 });
  return (
    <div className="takeoff">
      <h2>{t.tookOff(found.year)}</h2>
      <p>
        {t.tookOffText(times)}
        {found.event === 'world_cup' && ` ${t.worldCup(found.title, name)}`}
        {found.event === 'telenovela' && ` ${t.telenovela(found.title)}`}
      </p>
      <svg viewBox={`0 -4 ${WIDTH} ${HEIGHT + 24}`} role="img" aria-label={t.curve(first, last)}>
        <path className="area" d={`M0 ${HEIGHT}L${line.join('L')}L${WIDTH} ${HEIGHT}Z`} />
        <path className="line" d={`M${line.join('L')}`} />
        <path className="mark" d={`M${x(found.year)} -4V${HEIGHT}`} />
        <text x="0" y={HEIGHT + 17}>
          {first}
        </text>
        <text x={WIDTH} y={HEIGHT + 17} textAnchor="end">
          {last}
        </text>
      </svg>
    </div>
  );
}
