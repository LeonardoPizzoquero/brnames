import takeoffs from './generated/takeoffs.json';
import type { Texts } from './i18n.ts';
import { normalizeName } from './names.ts';
import { bestPlace, boomOf } from './recent.ts';

const WIDTH = 400;
const HEIGHT = 90;

/** When a name suddenly became common, by year or else by decade, and its place among the names of today's babies. */
export default function TakeOff({ name, t }: { name: string; t: Texts }) {
  const found = takeoffs.names.find((takeoff) => takeoff.name === normalizeName(name));
  const boom = found ? null : boomOf(name);
  const best = bestPlace(name);
  if (!found && !boom && !best) return null;
  const times = (ratio: number) =>
    ratio.toLocaleString(t.locale, { minimumFractionDigits: 0, maximumFractionDigits: ratio < 10 ? 1 : 0 });
  return (
    <div className="takeoff">
      {found && (
        <>
          <h2>{t.tookOff(found.year)}</h2>
          <p>
            {t.tookOffText(times(found.ratio))}
            {found.event === 'world_cup' && ` ${t.worldCup(found.title, name)}`}
            {found.event === 'telenovela' && ` ${t.telenovela(found.title)}`}
          </p>
          <Curve takeoff={found} t={t} />
        </>
      )}
      {boom && (
        <>
          <h2>{t.boomed(t.decade(boom.decade))}</h2>
          <p>{t.boomedText(times(boom.ratio))}</p>
        </>
      )}
      {best && <p>{t.bestPlace(best.year, best.place, best.sex === 'girls')}</p>}
    </div>
  );
}

function Curve({ takeoff, t }: { takeoff: { year: number; curve: number[] }; t: Texts }) {
  const { first, last } = takeoffs;
  const top = Math.max(...takeoff.curve);
  const x = (year: number) => ((year - first) / (last - first)) * WIDTH;
  const line = takeoff.curve.map((share, i) => `${x(first + i).toFixed(1)} ${(HEIGHT * (1 - share / top)).toFixed(1)}`);
  return (
    <svg viewBox={`0 -4 ${WIDTH} ${HEIGHT + 24}`} role="img" aria-label={t.curve(first, last)}>
      <path className="area" d={`M0 ${HEIGHT}L${line.join('L')}L${WIDTH} ${HEIGHT}Z`} />
      <path className="line" d={`M${line.join('L')}`} />
      <path className="mark" d={`M${x(takeoff.year)} -4V${HEIGHT}`} />
      <text x="0" y={HEIGHT + 17}>
        {first}
      </text>
      <text x={WIDTH} y={HEIGHT + 17} textAnchor="end">
        {last}
      </text>
    </svg>
  );
}
