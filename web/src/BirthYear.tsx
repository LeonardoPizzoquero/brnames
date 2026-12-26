import { useState } from 'react';

import takeoffs from './generated/takeoffs.json';
import type { Texts } from './i18n.ts';
import { displayName, withAccents } from './names.ts';
import { boomsOf, LAST_YEAR, mostRegistered, type Ranked } from './recent.ts';

const FIRST = Math.min(...takeoffs.names.map((takeoff) => takeoff.year));
const LAST_TAKEOFF = Math.max(...takeoffs.names.map((takeoff) => takeoff.year));
const YEARS = Array.from({ length: LAST_YEAR - FIRST + 1 }, (_, i) => FIRST + i);
const OPENING = 1972;

interface Props {
  t: Texts;
  addressOf: (name: string) => string;
  onChoose: (name: string) => void;
}

/** The names of a year, which visitors pick as the year of their birth. */
export default function BirthYear({ t, addressOf, onChoose }: Props) {
  const [year, setYear] = useState(OPENING);
  const ranking = mostRegistered(year);
  const risen = year > LAST_TAKEOFF ? boomsOf(year) : takeoffs.names.filter((takeoff) => takeoff.year === year);

  const link = (name: string) => (
    <a
      href={addressOf(name)}
      onClick={(event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        onChoose(name);
      }}
    >
      {name}
    </a>
  );
  const ranked = (title: string, names: Ranked[]) => (
    <div>
      <h3>{title}</h3>
      <ol>
        {names.map(({ name, people, isNew }) => (
          <li key={name}>
            {/* The census counts first names only, so a compound name has no map. */}
            {name.includes(' ') ? name : link(name)} <span>{people.toLocaleString(t.locale)}</span>
            {isNew && <em>{t.newName}</em>}
          </li>
        ))}
      </ol>
    </div>
  );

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
        {ranking && (
          <>
            <p>{t.registered(year)}</p>
            <div className="ranking">
              {ranked(t.girls, ranking.girls)}
              {ranked(t.boys, ranking.boys)}
            </div>
            <p className="note">{t.registeredNote(year)}</p>
          </>
        )}
        <p>
          {year > LAST_TAKEOFF ? t.decadeText(t.decade(year - (year % 10))) : risen.length ? t.yearText : t.yearNone}
        </p>
        <ul>
          {risen.map(({ name, ratio }) => (
            <li key={name}>
              {link(withAccents(displayName(name)))} {t.times(Math.round(ratio).toLocaleString(t.locale))}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
