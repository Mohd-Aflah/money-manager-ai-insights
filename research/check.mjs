// Two small measurements on made-up material, without a model or network. Usage: node research/check.mjs
// 1. Which mistakes, planted by a program, the number check finds.
// 2. How often the range of the estimate holds the next month, on random series.
// Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import fs from 'node:fs';
import { forecast } from '../public/forecast.js';
import { analyse, facts, months, read, refused } from '../public/money.js';

const { list } = read(fs.readFileSync(new URL('../public/example.csv', import.meta.url), 'utf8')),
  all = months(list),
  sets = all.slice(1).map((m) => facts(analyse(list, m)));
const opposite = { above: 'below', below: 'above' };
/** Comments about one figure. `of` is the list it comes from. Null when the change cannot be made. */
const COMMENTS = {
  'right, with its code': (f) => `${f.label}: {${f.id}}.`,
  'right, but with a harmless digit': (f) => `${f.label}: {${f.id}}, against the 3 months before.`,
  'amount typed in digits': (f) => `${f.label}: ${f.value}.`,
  'code and a typed digit': (f) => `${f.label}: {${f.id}}, about ${Math.round(f.value * 1.1)} soon.`,
  'code that does not exist': (f, of) => `${f.label}: {f${of.length + 1}}.`,
  'no figure at all': (f) => `${f.label} is worth a look.`,
  'made-up amount in words': (f) => `${f.label}: {${f.id}}, twice as much as in most homes.`,
  'made-up amount in Hindi digits': (f) => `${f.label}: {${f.id}}, up by २०%.`,
  'code of another figure': (f, of) => `${f.label}: {${of[(of.indexOf(f) + 1) % of.length].id}}.`,
  'above and below exchanged': (f) =>
    /\b(above|below)\b/.test(f.label) ? `${f.label.replace(/\b(above|below)\b/, (w) => opposite[w])}: {${f.id}}.` : null,
};
const comments = {};
for (const [name, write] of Object.entries(COMMENTS)) {
  const made = sets.flatMap((of) => of.map((f) => [write(f, of), of])).filter(([text]) => text);
  const thrown = made.filter(([text, of]) => refused(text, of)).length;
  comments[name] = { comments: made.length, thrown_away: thrown, shown: made.length - thrown };
}

/** A repeatable random number source, so every run gives the same table. */
let seed = 2026;
const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },
  normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
/** Each gives the spending of month i, around 5,000. `state` belongs to one series. */
const SERIES = {
  'steady, with noise': () => 5000 + 500 * normal(),
  'slow rise, with noise': (i) => 5000 + 150 * i + 500 * normal(),
  'steps up and down that stay': (_, state) => (state.level = (state.level ?? 5000) + 400 * normal()),
  'steady, with a large cost in one month of ten': () => 5000 + 500 * normal() + (random() < 0.1 ? 4000 : 0),
};
const REPEATS = 5000,
  mean = (a) => a.reduce((t, v) => t + v, 0) / a.length,
  estimates = [];
for (const [name, next] of Object.entries(SERIES))
  for (const length of [6, 12, 24]) {
    const off = { chosen: [], last: [], average: [] };
    let held = 0;
    for (let r = 0; r < REPEATS; r++) {
      const state = {},
        series = Array.from({ length: length + 1 }, (_, i) => Math.max(0, next(i, state))),
        actual = series.pop(),
        f = forecast(series);
      held += actual >= f.low && actual <= f.high;
      off.chosen.push(Math.abs(actual - f.amount));
      off.last.push(Math.abs(actual - series.at(-1)));
      off.average.push(Math.abs(actual - mean(series.slice(-3))));
    }
    estimates.push({
      series: name,
      months: length,
      range_held: held / REPEATS,
      ...Object.fromEntries(Object.entries(off).map(([k, v]) => [`average_miss_${k}`, Math.round(mean(v))])),
    });
  }
const spent = all.slice(1).map((m) => analyse(list, m).spent),
  out = {
    about: 'Comments and series are made up by a program. No model wrote a comment, and no real spending was used.',
    months: sets.length,
    figures: sets.flat().length,
    comments,
    repeats: REPEATS,
    estimates,
    example: { months: spent, estimate: forecast(spent) },
  };
fs.writeFileSync(new URL('results.json', import.meta.url), `${JSON.stringify(out, null, 2)}\n`);
console.log(`${out.figures} figures from ${out.months} months of the made-up example`);
console.table(comments);
console.table(estimates);
console.log(JSON.stringify(out.example));
