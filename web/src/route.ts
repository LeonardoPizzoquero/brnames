import { displayName, withAccents } from './names.ts';
import type { Language } from './i18n.ts';

export interface Route {
  /** As people write it, with accents. Empty on the first page. */
  name: string;
  language: Language;
}

/** `/nome/gabriel?lang=en` */
export function readRoute(location: Pick<Location, 'pathname' | 'search'>): Route {
  const [, page, slug = ''] = location.pathname.split('/');
  let name = '';
  try {
    if (page === 'nome') name = withAccents(displayName(decodeURIComponent(slug)));
  } catch {
    // A broken address has no name.
  }
  return { name, language: new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'pt' };
}

export function writeRoute({ name, language }: Route): string {
  const path = name ? `/nome/${encodeURIComponent(name.toLowerCase())}` : '/';
  return language === 'en' ? `${path}?lang=en` : path;
}
