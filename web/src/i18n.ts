import brazil from './generated/brazil.json';

export type Language = 'pt' | 'en';

const stateNames = new Map(brazil.states.map((state) => [state.id, state.name]));
export const stateName = (id: string) => stateNames.get(id) ?? id;

function list(items: string[], and: string): string {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} ${and} ${items.at(-1)}`;
}

const inEnglish = (ids: string[]) => list(ids.map(stateName), 'and');

const MASCULINE = ['AC', 'AM', 'AP', 'CE', 'DF', 'ES', 'MA', 'MT', 'PA', 'PI', 'PR', 'RJ', 'RN', 'RS', 'TO'];
const FEMININE = ['BA', 'PB'];

/** "no Acre, na Bahia e em Sergipe": in Portuguese some states take an article. */
export function inPortuguese(ids: string[]): string {
  const preposition = (id: string) => (MASCULINE.includes(id) ? 'no' : FEMININE.includes(id) ? 'na' : 'em');
  return list(
    ids.map((id) => `${preposition(id)} ${stateName(id)}`),
    'e',
  );
}

const pt = {
  title: (name: string) => (name ? `O nome ${name} no mapa do Brasil` : 'O mapa do seu nome no Brasil'),
  question: 'Digite um nome',
  placeholder: 'Ex.: Maria',
  examples: 'Ou veja',
  hull: 'SEU NOME',
  show: 'Ver o mapa',
  loading: 'Buscando o nome…',
  notFound: (name: string) =>
    `O Censo 2010 não divulga ${name}: menos de 20 pessoas tinham esse nome. Tente outra grafia.`,
  failed: 'Não deu para buscar o nome. Confira a internet e tente de novo.',
  retry: 'Tentar de novo',
  before: 'até 1929',
  decade: (year: number) => (year < 1930 ? 'até 1929' : year < 2000 ? `anos ${year}` : 'anos 2000'),
  bornIn: (year: number) => (year < 1930 ? 'nascidos até 1929' : `nascidos nos anos ${year}`),
  people: (count: string, name: string) => `${count} pessoas chamadas ${name} no Censo 2010.`,
  peak: (decade: string, share: string) =>
    share ? `O auge foi nos ${decade}: ${share} em cada mil nascidos.` : `O auge foi nos ${decade}.`,
  peakEarly: (share: string) =>
    share ? `O auge foi entre os nascidos até 1929: ${share} em cada mil.` : 'O auge foi entre os nascidos até 1929.',
  strongest: (ids: string[]) => `Nessa época era mais comum ${inPortuguese(ids)}.`,
  start: (decade: string, ids: string[]) => `Começou a pegar nos ${decade}, com mais força ${inPortuguese(ids)}.`,
  decades: 'Nascidos por década, no país',
  perThousand: 'em cada mil',
  play: 'Ver as décadas passarem',
  stop: 'Parar',
  none: 'nenhum, ou poucos para divulgar',
  pick: 'Toque em um estado para ver o número.',
  inState: (share: string, people: string) => `${share} em cada mil nascidos (${people} pessoas)`,
  scaleLow: 'raro',
  scaleHigh: (share: string) => `${share} em cada mil`,
  share: 'Enviar para alguém',
  copied: 'Link copiado',
  image: 'Baixar a imagem',
  table: 'Ver os números de todos os estados',
  state: 'Estado',
  leadTitle: 'Onde os nomes chegam primeiro',
  leadText: (names: number) =>
    `O Rio de Janeiro adota os nomes cerca de 2,6 anos antes do resto do país. Rondônia, 4,6 anos depois. O mapa vem de ${names} nomes, e outros 4.749 deram quase a mesma ordem.`,
  leadCapitals:
    'As capitais também saem na frente: as 25 que deu para medir adotam antes do interior do próprio estado.',
  leadUnknown: 'A renda do estado explica pouco dessa ordem.',
  leadPick: 'Toque em um estado para ver os anos.',
  ahead: (years: string) => `${years} anos antes do resto do país`,
  behind: (years: string) => `${years} anos depois do resto do país`,
  together: 'junto com o resto do país',
  leadLow: '4,6 anos depois',
  leadHigh: '4,6 antes',
  study: 'Ler a pesquisa e baixar os dados',
  source:
    'Fonte: IBGE, Censo 2010. Conta só o primeiro nome, sem acento. O estado é onde a pessoa morava em 2010, não onde nasceu, e quem já tinha morrido não aparece.',
  visits: 'Esta página conta visitas com o Google Analytics.',
  madeBy: 'Feito por',
  mapLabel: (name: string, born: string) => `Mapa do Brasil: ${name}, ${born}`,
  imageTitle: 'no mapa do Brasil',
  locale: 'pt-BR',
};

const en: typeof pt = {
  title: (name) => (name ? `The name ${name} on the map of Brazil` : 'The map of your name in Brazil'),
  question: 'Type a name',
  placeholder: 'e.g. Maria',
  examples: 'Or see',
  hull: 'YOUR NAME',
  show: 'Show the map',
  loading: 'Looking up the name…',
  notFound: (name) => `The 2010 census does not publish ${name}: fewer than 20 people had it. Try another spelling.`,
  failed: 'The name could not be loaded. Check your connection and try again.',
  retry: 'Try again',
  before: 'to 1929',
  decade: (year) => (year < 1930 ? 'to 1929' : `${year}s`),
  bornIn: (year) => (year < 1930 ? 'born up to 1929' : `born in the ${year}s`),
  people: (count, name) => `${count} people called ${name} in the 2010 census.`,
  peak: (decade, share) =>
    share ? `Its peak was the ${decade}: ${share} in every thousand births.` : `Its peak was the ${decade}.`,
  peakEarly: (share) =>
    share
      ? `Its peak was among people born up to 1929: ${share} in every thousand.`
      : 'Its peak was among people born up to 1929.',
  strongest: (ids) => `At that time it was most common in ${inEnglish(ids)}.`,
  start: (decade, ids) => `It took off in the ${decade}, strongest in ${inEnglish(ids)}.`,
  decades: 'Births by decade, whole country',
  perThousand: 'per thousand',
  play: 'Play the decades',
  stop: 'Stop',
  none: 'none, or too few to publish',
  pick: 'Tap a state to see its number.',
  inState: (share, people) => `${share} in every thousand births (${people} people)`,
  scaleLow: 'rare',
  scaleHigh: (share) => `${share} per thousand`,
  share: 'Send to someone',
  copied: 'Link copied',
  image: 'Download the picture',
  table: 'See the numbers of every state',
  state: 'State',
  leadTitle: 'Where names arrive first',
  leadText: (names) =>
    `Rio de Janeiro picks up names about 2.6 years before the rest of the country. Rondônia, 4.6 years after. The map comes from ${names} names, and 4,749 others gave almost the same order.`,
  leadCapitals:
    'State capitals are ahead too: all 25 that could be measured pick up names before the rest of their state.',
  leadUnknown: 'The income of the state explains little of this order.',
  leadPick: 'Tap a state to see the years.',
  ahead: (years) => `${years} years before the rest of the country`,
  behind: (years) => `${years} years after the rest of the country`,
  together: 'together with the rest of the country',
  leadLow: '4.6 years after',
  leadHigh: '4.6 before',
  study: 'Read the study and get the data',
  source:
    'Source: IBGE, 2010 census. Only first names, without accents. The state is where people lived in 2010, not where they were born, and people who had died are not counted.',
  visits: 'This page counts visits with Google Analytics.',
  madeBy: 'Made by',
  mapLabel: (name, born) => `Map of Brazil: ${name}, ${born}`,
  imageTitle: 'on the map of Brazil',
  locale: 'en-US',
};

export type Texts = typeof pt;
export const texts: Record<Language, Texts> = { pt, en };

/** A share per thousand: two decimals when small, none when large. */
export function formatShare(value: number, locale: string): string {
  if (value === 0) return '0';
  if (value < 0.01) return `< ${(0.01).toLocaleString(locale)}`;
  const digits = value >= 10 ? 0 : value >= 1 ? 1 : 2;
  return value.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
