import { useCallback, useEffect, useRef, useState } from 'react';

import BirthYear from './BirthYear.tsx';
import Boat from './Boat.tsx';
import { texts } from './i18n.ts';
import LeadMap from './LeadMap.tsx';
import { displayName, loadCounts, normalizeName, type Counts } from './names.ts';
import NameResult from './NameResult.tsx';
import { readRoute, writeRoute, type Route } from './route.ts';

const EXAMPLES = ['Maria', 'Raimundo', 'Gabriel'];

/** What came back for one request. `request` tells an old answer from the current one. */
type Answer = { request: string } & ({ status: 'missing' | 'failed' } | { status: 'ready'; counts: Counts });

export default function App() {
  const [route, setRoute] = useState<Route>(() => readRoute(location));
  const [attempt, setAttempt] = useState(0);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const { name } = route;
  const [typed, setTyped] = useState(name);
  const field = useRef<HTMLInputElement>(null);
  const t = texts[route.language];
  const request = `${name} ${attempt}`;
  const state = answer?.request === request ? answer : null;

  const enter = useCallback((next: Route) => {
    setRoute(next);
    setTyped(next.name);
  }, []);
  const go = (next: Route) => {
    history.pushState(null, '', writeRoute(next));
    enter(next);
  };

  useEffect(() => {
    const back = () => enter(readRoute(location));
    addEventListener('popstate', back);
    return () => removeEventListener('popstate', back);
  }, [enter]);

  useEffect(() => {
    if (!name) return;
    const stop = new AbortController();
    loadCounts(normalizeName(name), stop.signal).then(
      (counts) => {
        if (!stop.signal.aborted)
          setAnswer(counts ? { request, status: 'ready', counts } : { request, status: 'missing' });
      },
      () => {
        if (!stop.signal.aborted) setAnswer({ request, status: 'failed' });
      },
    );
    return () => stop.abort();
  }, [name, request]);

  useEffect(() => {
    document.documentElement.lang = t.locale;
    document.title = t.title(name);
  }, [t, name]);

  return (
    <>
      <header className="hull">
        <nav>
          <a className="wordmark" href="/">
            brnames
          </a>
          <span className="languages">
            {(['pt', 'en'] as const).map((language) => (
              <button
                key={language}
                type="button"
                aria-pressed={language === route.language}
                onClick={() => go({ ...route, language })}
              >
                {language === 'pt' ? 'Português' : 'English'}
              </button>
            ))}
          </span>
        </nav>
        <div className="wake" aria-hidden="true" />
        <div className="scene">
          <div className="ask">
            <h1>{t.title(name)}</h1>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const wanted = displayName(typed);
                if (wanted) go({ ...route, name: wanted });
                field.current?.blur();
              }}
            >
              <label htmlFor="name">{t.question}</label>
              <div className="field">
                <input
                  id="name"
                  ref={field}
                  value={typed}
                  placeholder={t.placeholder}
                  onChange={(event) => setTyped(event.target.value)}
                  onFocus={(event) => event.target.select()}
                  maxLength={40}
                  autoComplete="given-name"
                  autoCapitalize="words"
                  spellCheck={false}
                  enterKeyHint="search"
                />
                <button type="submit">{t.show}</button>
              </div>
            </form>
            <p className="examples">
              {t.examples}{' '}
              {EXAMPLES.map((example) => (
                <a
                  key={example}
                  href={writeRoute({ ...route, name: example })}
                  onClick={(event) => {
                    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
                    event.preventDefault();
                    go({ ...route, name: example });
                  }}
                >
                  {example}
                </a>
              ))}
            </p>
          </div>
          <div key={name} className={name ? 'arrives' : undefined}>
            <Boat name={displayName(typed).toUpperCase()} empty={t.hull} />
          </div>
        </div>
        <div className="water" aria-hidden="true" />
      </header>
      <main>
        {!name ? null : state?.status === 'ready' ? (
          <NameResult key={name} name={name} counts={state.counts} t={t} />
        ) : (
          <div className="notice" role="status">
            {!state && <p>{t.loading}</p>}
            {state?.status === 'missing' && <p>{t.notFound(name)}</p>}
            {state?.status === 'failed' && (
              <>
                <p>{t.failed}</p>
                <button type="button" onClick={() => setAttempt(attempt + 1)}>
                  {t.retry}
                </button>
              </>
            )}
          </div>
        )}
        <BirthYear
          t={t}
          addressOf={(chosen) => writeRoute({ ...route, name: chosen })}
          onChoose={(chosen) => {
            go({ ...route, name: chosen });
            scrollTo({ top: 0 });
          }}
        />
        <LeadMap t={t} />
      </main>
      <footer>
        <p>{t.source}</p>
        <p>
          {t.visits} {t.madeBy} <a href="https://www.leonardopizzoquero.dev">Leonardo Pizzoquero</a>.
        </p>
      </footer>
    </>
  );
}
