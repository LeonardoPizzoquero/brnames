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
  notFound: (name: string) => `O Censo 2022 não divulga ${name}: pouca gente tem esse nome. Tente outra grafia.`,
  failed: 'Não deu para buscar o nome. Confira a internet e tente de novo.',
  retry: 'Tentar de novo',
  before: 'até 1939',
  decade: (year: number) => (year < 1940 ? 'anos até 1939' : `anos ${year}`),
  bornIn: (year: number) =>
    year < 1940 ? 'nascidos até 1939' : year < 2020 ? `nascidos nos anos ${year}` : 'nascidos de 2020 a 2022',
  people: (count: string, name: string) => `${count} pessoas chamadas ${name} no Censo 2022.`,
  peak: (decade: string, share: string) =>
    share ? `O auge foi nos ${decade}: ${share} em cada mil nascidos.` : `O auge foi nos ${decade}.`,
  peakEarly: (share: string) =>
    share ? `O auge foi entre os nascidos até 1939: ${share} em cada mil.` : 'O auge foi entre os nascidos até 1939.',
  rising: (share: string) => `O auge é agora: ${share || 'poucos'} em cada mil nascidos de 2020 a 2022.`,
  strongestNow: (ids: string[]) => `Entre as crianças pequenas, é mais comum ${inPortuguese(ids)}.`,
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
  tookOff: (year: number) => `Explodiu em ${year}`,
  tookOffText: (times: string) => `Ficou ${times} vezes mais comum que nos quatro anos anteriores.`,
  worldCup: (year: string, name: string) =>
    `Em ${year}, um jogador chamado ${name} foi à Copa pelo Brasil. Pode ser coincidência.`,
  telenovela: (title: string) =>
    `A novela ${title} tinha esse nome entre os personagens principais. Pode ser coincidência.`,
  curve: (from: number, to: number) => `Nascidos por ano, de ${from} a ${to}`,
  boomed: (decade: string) => `Explodiu nos ${decade}`,
  boomedText: (times: string) => `Ficou ${times} vezes mais comum que na década anterior.`,
  bestPlace: (year: number, place: number, girls: boolean) =>
    `Em ${year}, foi o ${place === 1 ? '' : `${place}º `}nome de ${girls ? 'menina' : 'menino'} mais registrado nos cartórios.`,
  yearTitle: 'Os nomes do ano em que você nasceu',
  yearLabel: 'Ano',
  yearText: 'Explodiram nesse ano. Quantas vezes o nome ficou mais comum que nos quatro anos anteriores:',
  yearNone: 'Nenhum nome deu um salto claro nesse ano. Tente um ano vizinho.',
  decadeText: (decade: string) =>
    `Explodiram nos ${decade}. Quantas vezes o nome ficou mais comum que na década anterior, já que o Censo só separa por década:`,
  registered: (year: number) => `Os nomes mais registrados nos cartórios em ${year}:`,
  registeredNote: (year: number): string =>
    year === 2017
      ? 'Lista da Arpen-Brasil com cartórios de 16 estados. Nomes compostos contam à parte.'
      : year === 2019
        ? 'Lista da Arpen-Brasil. Os números de 2019 destoam dos outros anos. Nomes compostos contam à parte.'
        : 'Lista da Arpen-Brasil, até dezembro. Nomes compostos contam à parte.',
  girls: 'Meninas',
  boys: 'Meninos',
  newName: 'novo na lista',
  times: (times: string) => `${times}×`,
  leadTitle: 'Onde os nomes chegam primeiro',
  leadText: (names: number) =>
    `O Rio de Janeiro adota os nomes cerca de 2,6 anos antes do resto do país. Rondônia, 4,6 anos depois. O mapa vem de ${names} nomes, e outros 4.749 deram quase a mesma ordem. A conta usa o Censo 2010.`,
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
    'Fonte: IBGE, Censo 2022. Conta só o primeiro nome, sem acento. O estado é onde a pessoa morava em 2022, não onde nasceu, e quem já tinha morrido não aparece. O ano em que um nome explodiu vem da data de nascimento de 2,3 milhões de candidatos a eleições (TSE), nascidos de 1945 a 2002. De 2002 em diante, os saltos são por década, pelo Censo, e os mais registrados desde 2017 vêm da Arpen-Brasil, que reúne os cartórios.',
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
  notFound: (name) => `The 2022 census does not publish ${name}: few people have it. Try another spelling.`,
  failed: 'The name could not be loaded. Check your connection and try again.',
  retry: 'Try again',
  before: 'to 1939',
  decade: (year) => (year < 1940 ? 'years to 1939' : `${year}s`),
  bornIn: (year) => (year < 1940 ? 'born up to 1939' : year < 2020 ? `born in the ${year}s` : 'born from 2020 to 2022'),
  people: (count, name) => `${count} people called ${name} in the 2022 census.`,
  peak: (decade, share) =>
    share ? `Its peak was the ${decade}: ${share} in every thousand births.` : `Its peak was the ${decade}.`,
  peakEarly: (share) =>
    share
      ? `Its peak was among people born up to 1939: ${share} in every thousand.`
      : 'Its peak was among people born up to 1939.',
  rising: (share) => `Its peak is now: ${share || 'a few'} in every thousand born from 2020 to 2022.`,
  strongestNow: (ids) => `Among young children, it is most common in ${inEnglish(ids)}.`,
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
  tookOff: (year) => `Took off in ${year}`,
  tookOffText: (times) => `It became ${times} times as common as in the four years before.`,
  worldCup: (year, name) =>
    `In ${year}, a player called ${name} went to the World Cup with Brazil. It may be a coincidence.`,
  telenovela: (title) => `The telenovela ${title} had a leading character with this name. It may be a coincidence.`,
  curve: (from, to) => `Births by year, ${from} to ${to}`,
  boomed: (decade) => `Took off in the ${decade}`,
  boomedText: (times) => `It became ${times} times as common as in the decade before.`,
  bestPlace: (year, place, girls) =>
    `In ${year} it was ${place === 1 ? 'the name most given' : `number ${place} among the names given`} to baby ${girls ? 'girls' : 'boys'}.`,
  yearTitle: 'The names of the year you were born',
  yearLabel: 'Year',
  yearText: 'They took off that year. How many times as common as in the four years before:',
  yearNone: 'No name made a clear jump in that year. Try a year nearby.',
  decadeText: (decade) =>
    `They took off in the ${decade}. How many times as common as in the decade before, since the census only tells decades apart:`,
  registered: (year) => `The names most registered in ${year}:`,
  registeredNote: (year) =>
    year === 2017
      ? 'List by Arpen-Brasil, with the civil registries of 16 states. Compound names count apart.'
      : year === 2019
        ? 'List by Arpen-Brasil. The numbers of 2019 do not match the other years. Compound names count apart.'
        : 'List by Arpen-Brasil, up to December. Compound names count apart.',
  girls: 'Girls',
  boys: 'Boys',
  newName: 'new on the list',
  times: (times) => `${times}×`,
  leadTitle: 'Where names arrive first',
  leadText: (names) =>
    `Rio de Janeiro picks up names about 2.6 years before the rest of the country. Rondônia, 4.6 years after. The map comes from ${names} names, and 4,749 others gave almost the same order. It uses the 2010 census.`,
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
    'Source: IBGE, 2022 census. Only first names, without accents. The state is where people lived in 2022, not where they were born, and people who had died are not counted. The year a name took off comes from the birth dates of 2.3 million candidates in elections (TSE), born from 1945 to 2002. From 2002 on, take-offs are by decade, from the census, and the names most registered since 2017 come from Arpen-Brasil, the association of civil registries.',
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
