// Gives the most common names a page of their own, so that search engines and link previews can read them.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

import { replaceOnce, selfContained } from './page.mjs';

const SITE = 'https://brnames.leonardopizzoquero.dev';
const dist = new URL('../dist/', import.meta.url);
const popular = JSON.parse(readFileSync(new URL('../src/generated/popular.json', import.meta.url), 'utf8'));
const spellings = JSON.parse(readFileSync(new URL('../src/generated/spellings.json', import.meta.url), 'utf8'));
const template = selfContained(readFileSync(new URL('index.html', dist), 'utf8'), (path) =>
  readFileSync(new URL(`.${path}`, dist), 'utf8'),
);
writeFileSync(new URL('index.html', dist), template);

mkdirSync(new URL('nome/', dist), { recursive: true });
for (const name of popular) {
  const slug = name.toLowerCase();
  const written = spellings[name] ?? name[0] + slug.slice(1);
  const title = `O nome ${written} no mapa do Brasil`;
  const description = `Em que estados e em que décadas o nome ${written} foi mais comum no Brasil. Dados do IBGE.`;
  let page = template;
  page = replaceOnce(page, '<title>O mapa do seu nome no Brasil</title>', `<title>${title}</title>`);
  page = replaceOnce(page, '<h1>O mapa do seu nome no Brasil</h1>', `<h1>${title}</h1>`);
  page = replaceOnce(page, `rel="canonical" href="${SITE}/"`, `rel="canonical" href="${SITE}/nome/${slug}"`);
  page = replaceOnce(page, `property="og:url" content="${SITE}/"`, `property="og:url" content="${SITE}/nome/${slug}"`);
  page = replaceOnce(
    page,
    'property="og:title" content="O mapa do seu nome no Brasil"',
    `property="og:title" content="${title}"`,
  );
  page = replaceOnce(
    page,
    'content="Digite um nome e veja em que estados e em que décadas ele foi mais comum no Brasil. Dados do IBGE."',
    `content="${description}"`,
  );
  // `gabriel.html`, not `gabriel/index.html`: Cloudflare serves it without a slash at the end.
  writeFileSync(new URL(`nome/${slug}.html`, dist), page);
}

const addresses = ['/', ...popular.map((name) => `/nome/${name.toLowerCase()}`)];
writeFileSync(
  new URL('sitemap.xml', dist),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${addresses
    .map((address) => `  <url><loc>${SITE}${address}</loc></url>`)
    .join('\n')}\n</urlset>\n`,
);
writeFileSync(new URL('robots.txt', dist), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`${popular.length} pages of names`);
