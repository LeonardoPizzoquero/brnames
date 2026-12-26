import { useState } from 'react';

import takeoffs from './generated/takeoffs.json';
import type { Texts } from './i18n.ts';
import { displayName, withAccents } from './names.ts';

const FIRST = Math.min(...takeoffs.names.map((takeoff) => takeoff.year));
const LAST = Math.max(...takeoffs.names.map((takeoff) => takeoff.year));
const YEARS = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i);
const OPENING = 1972;

interface Props {
  t: Texts;
  addressOf: (name: string) => string;
  onChoose: (name: string) => void;
}

/** The names that took off in a year, which visitors pick as the year of their birth. */
export default function BirthYear({ t, addressOf, onChoose }: Props) {
  const [year, setYear] = useState(OPENING);
  const found = takeoffs.names.filter((takeoff) => takeoff.year === year);
  return (
    <section className="birth-year" aria-labelledby="birth-year-title">
      <h2 id="birth-year-title">{t.yearTitle}</h2>
      <p>
        <label>
          {t.yearLabel}{' '}
          <select value={year} onChange={(event) => setYear(Number(event.target.value))}>
            {YEARS.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
      </p>
      <div aria-live="polite">
        <p>{found.length ? t.yearText : t.yearNone}</p>
        <ul>
          {found.map((takeoff) => {
            const name = withAccents(displayName(takeoff.name));
            return (
              <li key={takeoff.name}>
                <a
                  href={addressOf(name)}
                  onClick={(event) => {
                    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
                    event.preventDefault();
                    onChoose(name);
                  }}
                >
                  {name}
                </a>{' '}
                {t.times(Math.round(takeoff.ratio).toLocaleString(t.locale))}
              </li>
            );
          })}
        </ul>
      </div>
      <p className="note">{t.yearLimit}</p>
    </section>
  );
}
