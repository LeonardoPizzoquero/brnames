import { DECADES } from './names.ts';
import { formatShare, type Texts } from './i18n.ts';

interface Props {
  national: number[];
  chosen: number;
  onChoose: (decade: number) => void;
  t: Texts;
}

/** The country by decade: a bar chart in which each bar chooses the decade of the map. */
export default function Decades({ national, chosen, onChoose, t }: Props) {
  const top = Math.max(...national);
  return (
    <fieldset className="decades">
      <legend>
        {t.decades} <span>({t.perThousand})</span>
      </legend>
      <div className="bars">
        {DECADES.map((year, d) => (
          <label key={year} className={d === chosen ? 'bar chosen' : 'bar'}>
            <input
              type="radio"
              name="decade"
              checked={d === chosen}
              onChange={() => onChoose(d)}
              aria-label={`${t.bornIn(year)}: ${formatShare(national[d]!, t.locale)}`}
            />
            <span className="bar-track" aria-hidden="true">
              <span className="bar-value">{formatShare(national[d]!, t.locale)}</span>
              <span className="bar-fill" style={{ height: `${(100 * national[d]!) / top}%` }} />
            </span>
            <span className="bar-year" aria-hidden="true">
              {year < 1940 ? t.before : year}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
