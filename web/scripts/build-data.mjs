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
    people: Object.keys(state)
      .filter((column) => column.startsWith('people_'))
      .map((column) => Number(state[column])),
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
// The country is more than the sum of the states: IBGE hides small counts.
const names = new Map(
  packed('data/country.csv.gz').map(({ name, counts }) => [name, { country: counts, states: states.map(() => 0) }]),
);
for (const { name, place, counts } of packed('data/names.csv.gz')) names.get(name).states[order.get(place)] = counts;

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

const people = ({ country }) => country.reduce((sum, value) => sum + value, 0);
const popular = [...names]
  .map(([name, counts]) => [name, people(counts)])
  .sort((a, b) => b[1] - a[1])
  .slice(0, PRERENDERED)
  .map(([name]) => name);

const study = JSON.parse(read('study/results.json'));
const generated = new URL('src/generated/', web);
mkdirSync(generated, { recursive: true });
writeFileSync(new URL('brazil.json', generated), JSON.stringify(brazil));
writeFileSync(new URL('shards.json', generated), JSON.stringify([...shards.keys()].sort()));
writeFileSync(new URL('popular.json', generated), JSON.stringify(popular));
writeFileSync(
  new URL('lead.json', generated),
  JSON.stringify({
    names: study.names.closed,
    capitals: study.H3_capitals,
    states: study.lead_in_years.states_closed_names,
  }),
);
console.log(`${names.size} names in ${shards.size} files`);
