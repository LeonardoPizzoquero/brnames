import { useState } from 'react';

import BrazilMap from './BrazilMap.tsx';
import { diverging } from './color.ts';
import brazil from './generated/brazil.json';
import lead from './generated/lead.json';
import { stateName, type Texts } from './i18n.ts';

const REPOSITORY = 'https://github.com/LeonardoPizzoquero/brnames';
const years = lead.states as Record<string, number>;
const furthest = Math.max(...Object.values(years).map(Math.abs));

export default function LeadMap({ t }: { t: Texts }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const describe = (id: string) => {
    const value = years[id]!;
    if (value === 0) return t.together;
    const text = Math.abs(value).toLocaleString(t.locale);
    return value > 0 ? t.ahead(text) : t.behind(text);
  };
  return (
    <section className="lead-section" aria-labelledby="lead-title">
      <div className="words">
        <h2 id="lead-title">{t.leadTitle}</h2>
        <p>{t.leadText(lead.names)}</p>
        <p>{t.leadCapitals}</p>
        <p>{t.leadUnknown}</p>
        <p>
          <a href={REPOSITORY}>{t.study}</a>
        </p>
      </div>
      <figure className="map-side">
        <figcaption>
          <span className="scale both">
            {t.leadLow}
            <i aria-hidden="true" />
            {t.leadHigh}
          </span>
        </figcaption>
        <BrazilMap
          label={t.leadTitle}
          paints={brazil.states.map((state) => diverging(years[state.id]! / furthest))}
          values={brazil.states.map((state) => describe(state.id))}
          chosen={chosen}
          onChoose={setChosen}
        />
        <p className="readout" aria-live="polite">
          {chosen ? (
            <>
              <strong>{stateName(chosen)}:</strong> {describe(chosen)}
            </>
          ) : (
            t.leadPick
          )}
        </p>
      </figure>
    </section>
  );
}
