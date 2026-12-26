// Turns the data of the study into the files that the page reads.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

import { toPaths } from './geometry.mjs';

const root = new URL('../../', import.meta.url);
const web = new URL('../', import.meta.url);
const PRERENDERED = 500;

const lines = (text) => text.trim().split('\n');
const table = (text) => {
  const [head, ...rows] = lines(text).map((line) => line.split(','));
  return rows.map((row) => Object.fromEntries(row.map((value, i) => [head[i], value])));
};
const read = (path) => readFileSync(new URL(path, root), 'utf8');

const states = table(read('data/states.csv'));
const people2022 = new Map(table(read('data/people_2022.csv')).map((row) => [row.state, row]));
const shapes = JSON.parse(read('data/states.geojson')).features;
const drawn = toPaths(states.map((state) => shapes.find((shape) => String(shape.properties.codarea) === state.code)));
const brazil = {
  width: drawn.width,
  height: drawn.height,
  states: states.map((state, i) => ({
    id: state.state,
    code: Number(state.code),
    name: state.name,
    ...drawn.shapes[i],
    people: Object.entries(people2022.get(state.state))
      .filter(([column]) => column !== 'code' && column !== 'state')
      .map(([, value]) => Number(value)),
  })),
};

const order = new Map(states.map((state, i) => [state.state, i]));
const packed = (path) =>
  lines(gunzipSync(readFileSync(new URL(path, root))).toString('utf8'))
    .slice(1)
    .map((line) => {
      const [name, place, ...counts] = line.split(',');
      return { name, place, counts: counts.map(Number) };
    });
const totals = new Map(table(read('data/totals_2022.csv')).map((row) => [row.name, Number(row.people)]));
// The country is more than the sum of the states: IBGE hides small counts.
const names = new Map(
  packed('data/country_2022.csv.gz').map(({ name, counts }) => [
    name,
    { country: counts, total: totals.get(name), states: states.map(() => 0) },
  ]),
);
for (const { name, place, counts } of packed('data/names_2022.csv.gz'))
  names.get(name).states[order.get(place)] = counts;

const shards = new Map();
for (const [name, counts] of names) {
  const key = name.slice(0, 2).toLowerCase();
  if (!shards.has(key)) shards.set(key, {});
  shards.get(key)[name] = counts;
}
const publicNames = new URL('public/names/', web);
rmSync(publicNames, { recursive: true, force: true });
mkdirSync(publicNames, { recursive: true });
for (const [key, shard] of shards) writeFileSync(new URL(`${key}.json`, publicNames), JSON.stringify(shard));

const popular = [...names]
  .map(([name, { total }]) => [name, total])
  .sort((a, b) => b[1] - a[1])
  .slice(0, PRERENDERED)
  .map(([name]) => name);

// Take-offs, each with its curve: people with the name in every 10,000 born in the year.
const FIRST_SHOWN = 1945;
const LAST_SHOWN = 2002;
const years = lines(gunzipSync(readFileSync(new URL('data/births.csv.gz', root))).toString('utf8')).map((line) =>
  line.split(','),
);
const from = years[0].indexOf(String(FIRST_SHOWN));
const to = years[0].indexOf(String(LAST_SHOWN)) + 1;
const born = new Map(years.slice(1).map(([name, ...counts]) => [name, counts.map(Number)]));
const everyone = born.get('*');
const takeoffs = lines(read('data/takeoffs.csv'))
  .slice(1)
  .map((line) => {
    const [name, year, ratio, , , event, ...title] = line.split(',');
    const row = born.get(name);
    const curve = [];
    for (let i = from - 1; i < to - 1; i += 1) curve.push(Number(((10_000 * row[i]) / everyone[i]).toFixed(1)));
    return {
      name,
      year: Number(year),
      ratio: Number(ratio),
      event,
      title: title.join(',').replace(/^"|"$/g, ''),
      curve,
    };
  });
const spellings = Object.fromEntries(
  table(read('data/spellings.csv'))
    .filter((row) => names.has(row.name) || takeoffs.some((takeoff) => takeoff.name === row.name))
    .map((row) => [row.name, row.spelling[0] + row.spelling.slice(1).toLowerCase()]),
);

// The civil registries write names with their accents, and theirs are the spellings of today's children.
const registry = JSON.parse(read('data/registry.json')).years;
const plain = (name) =>
  name
    .normalize('NFD')
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase();
for (const [name] of registry.flatMap(({ girls, boys }) => [...girls, ...boys]))
  if (!name.includes(' ')) spellings[plain(name)] = name;

// After 2001 there are too few candidates, but the census has everyone by decade.
const FIRST_BOOM = 7; // the 2000s, counting from the people born before 1940
const LEAST_RATIO = 3;
const LEAST_PEOPLE = 5000;
const inDecade = (d) => brazil.states.reduce((sum, state) => sum + state.people[d], 0);
const booms = [];
for (const [name, { country }] of names)
  for (let d = FIRST_BOOM; d < country.length; d += 1) {
    // Half a person at least, so that a name nobody had can be compared.
    const before = Math.max(country[d - 1], 0.5) / inDecade(d - 1);
    const share = country[d] / inDecade(d);
    const ratio = share / before;
    if (country[d] >= LEAST_PEOPLE && ratio >= LEAST_RATIO)
      booms.push({
        name,
        decade: 1930 + 10 * d,
        ratio: Number(ratio.toFixed(1)),
        gain: Number((1000 * (share - before)).toFixed(2)),
        people: country[d],
      });
  }
booms.sort((a, b) => a.decade - b.decade || b.ratio - a.ratio);

const study = JSON.parse(read('study/results.json'));
const generated = new URL('src/generated/', web);
mkdirSync(generated, { recursive: true });
writeFileSync(new URL('brazil.json', generated), JSON.stringify(brazil));
writeFileSync(new URL('shards.json', generated), JSON.stringify([...shards.keys()].sort()));
writeFileSync(new URL('popular.json', generated), JSON.stringify(popular));
writeFileSync(new URL('registry.json', generated), JSON.stringify(registry));
writeFileSync(new URL('booms.json', generated), JSON.stringify(booms));
writeFileSync(new URL('spellings.json', generated), JSON.stringify(spellings));
writeFileSync(
  new URL('takeoffs.json', generated),
  JSON.stringify({ first: FIRST_SHOWN, last: LAST_SHOWN, names: takeoffs }),
);
writeFileSync(
  new URL('lead.json', generated),
  JSON.stringify({
    names: study.names.closed,
    capitals: study.H3_capitals,
    states: study.lead_in_years.states_closed_names,
  }),
);
console.log(`${names.size} names in ${shards.size} files`);
