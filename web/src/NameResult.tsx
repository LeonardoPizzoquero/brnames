import { useEffect, useMemo, useState } from 'react';

import BrazilMap from './BrazilMap.tsx';
import { sequential } from './color.ts';
import Decades from './Decades.tsx';
import brazil from './generated/brazil.json';
import { formatShare, stateName, type Texts } from './i18n.ts';
import { DECADES, type Counts } from './names.ts';
import { drawPicture } from './picture.ts';
import { tellStory } from './story.ts';
import TakeOff from './TakeOff.tsx';

const STEP_MS = 900;

interface Props {
  name: string;
  counts: Counts;
  t: Texts;
}

function save(blob: Blob, file: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = file;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

export default function NameResult({ name, counts, t }: Props) {
  const story = useMemo(() => tellStory(counts), [counts]);
  const [decade, setDecade] = useState(story.peak);
  const [playing, setPlaying] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      setDecade(decade + 1);
      if (decade + 1 === DECADES.length - 1) setPlaying(false);
    }, STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, decade]);

  // One when every state is hidden: the map stays pale.
  const top = Math.max(...story.perThousand.flat()) || 1;
  const paints = story.perThousand.map((row) => sequential(row[decade]! / top));
  const describe = (i: number, d: number) => {
    const people = counts.states[i]![d]!;
    if (!people) return t.none;
    return t.inState(formatShare(story.perThousand[i]![d]!, t.locale), people.toLocaleString(t.locale));
  };
  const values = brazil.states.map((_, i) => describe(i, decade));
  const born = t.bornIn(DECADES[decade]!);
  const position = brazil.states.findIndex((state) => state.id === chosen);
  const peakShare = story.national[story.peak]! < 0.01 ? '' : formatShare(story.national[story.peak]!, t.locale);

  const send = async () => {
    const link = { title: t.title(name), url: location.href };
    if (navigator.share) {
      // Closing the share sheet rejects: nothing to report.
      await navigator.share(link).catch(() => undefined);
      return;
    }
    await navigator.clipboard.writeText(link.url);
    setCopied(true);
  };

  return (
    <section className="result" aria-label={name}>
      <figure className="map-side">
        <figcaption>
          <strong>{born}</strong>
          <span className="scale">
            {t.scaleLow}
            <i aria-hidden="true" />
            {t.scaleHigh(formatShare(top, t.locale))}
          </span>
        </figcaption>
        <BrazilMap
          label={t.mapLabel(name, born)}
          paints={paints}
          values={values}
          chosen={chosen}
          onChoose={setChosen}
        />
        <p className="readout" aria-live="polite">
          {chosen ? (
            <>
              <strong>{stateName(chosen)}:</strong> {values[position]}
            </>
          ) : (
            t.pick
          )}
        </p>
      </figure>
      <div className="words">
        <Decades
          national={story.national}
          chosen={decade}
          onChoose={(next) => {
            setPlaying(false);
            setDecade(next);
          }}
          t={t}
        />
        <button
          type="button"
          className="quiet"
          onClick={() => {
            if (!playing) setDecade(0);
            setPlaying(!playing);
          }}
        >
          {playing ? t.stop : t.play}
        </button>
        <p className="lead">{t.people(story.people.toLocaleString(t.locale), name)}</p>
        {story.start && <p>{t.start(t.decade(DECADES[story.start.decade]!), story.start.states)}</p>}
        <p>
          {story.rising
            ? t.rising(peakShare)
            : story.peak === 0
              ? t.peakEarly(peakShare)
              : t.peak(t.decade(DECADES[story.peak]!), peakShare)}{' '}
          {story.strongest.length > 0 && (story.rising ? t.strongestNow : t.strongest)(story.strongest)}
        </p>
        <TakeOff name={name} t={t} />
        <div className="actions">
          <button type="button" onClick={() => void send()}>
            {copied ? t.copied : t.share}
          </button>
          <button
            type="button"
            className="quiet"
            onClick={() =>
              void drawPicture(paints, {
                name: name.toUpperCase(),
                line: `${t.imageTitle}, ${born}`,
                address: location.host,
              }).then((blob) => save(blob, `${name.toLowerCase()}.png`))
            }
          >
            {t.image}
          </button>
        </div>
      </div>
      <details>
        <summary>{t.table}</summary>
        <div className="table">
          <table>
            <thead>
              <tr>
                <th scope="col">{t.state}</th>
                {DECADES.map((year) => (
                  <th scope="col" key={year}>
                    {year < 1940 ? t.before : year}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {brazil.states.map((state, i) => (
                <tr key={state.id}>
                  <th scope="row">{state.name}</th>
                  {counts.states[i]!.map((count, d) => (
                    <td key={DECADES[d]}>{count ? count.toLocaleString(t.locale) : '–'}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
