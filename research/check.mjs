// Two small measurements on made-up material, without a model or network. Usage: node research/check.mjs
// 1. Which mistakes, planted by a program, the number check finds.
// 2. How often the range of the estimate holds the next month, on random series.
// The first material was used to find and correct faults. The new material was written after the correction.
// Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import fs from 'node:fs';
import { forecast } from '../public/forecast.js';
import { analyse, facts, months, read, refused } from '../public/money.js';
import { RIGHT, SPENDING, WRONG } from './comments-new.mjs';
import { FIRST, NEW, source } from './series.mjs';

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
    /\b(above|below)\b/.test(f.label)
      ? `${f.label.replace(/\b(above|below)\b/, (w) => opposite[w])}: {${f.id}}.`
      : null,
};
const comments = {};
for (const [name, write] of Object.entries(COMMENTS)) {
  const made = sets.flatMap((of) => of.map((f) => [write(f, of), of, f])).filter(([text]) => text);
  const thrown = made.filter(([text, of]) => refused(text, of)).length;
  comments[name] = { comments: made.length, thrown_away: thrown, shown: made.length - thrown };
  const passed = made.filter(([text, of]) => !refused(text, of));
  // A change of zero can be called either way, and a change in percent is still the change that the label names.
  if (name === 'above and below exchanged')
    comments[name].shown_with_a_change_of_zero = passed.filter(([, , f]) => f.value === 0).length;
  if (name === 'code of another figure')
    comments[name].shown_with_the_same_change_in_percent = passed.filter(
      ([, of, f]) => /: amount (above|below) usual$/.test(f.label) && of[of.indexOf(f) + 1].kind === 'percent',
    ).length;
}

/** The new comments, about every category that has a usual amount and differs from it. */
const fresh = { right: {}, wrong: {} };
let about = 0;
for (const month of months(SPENDING).slice(1)) {
  const of = facts(analyse(SPENDING, month)),
    id = (label) => of.find((f) => f.label === label)?.id,
    total = { now: id('Total spent this month') },
    all = analyse(SPENDING, month)
      .categories.filter((c) => c.usual && Math.abs(c.now - c.usual) / c.usual > 0.05 && c.now)
      .map((c) => ({
        name: c.name,
        up: c.now > c.usual,
        now: id(`${c.name}: spent this month`),
        usual: id(`${c.name}: usual amount`),
        gap: id(`${c.name}: amount ${c.now > c.usual ? 'above' : 'below'} usual`),
        pct: id(`${c.name}: percent ${c.now > c.usual ? 'above' : 'below'} usual`),
      }));
  if (all.length < 2) continue;
  about += all.length;
  for (const [kind, set] of Object.entries({ right: RIGHT, wrong: WRONG }))
    for (const [name, write] of Object.entries(set)) {
      const row = (fresh[kind][name] ??= { comments: 0, thrown_away: 0, shown: 0 });
      all.forEach((c, i) => {
        row.comments++;
        row[refused(write(c, all[(i + 1) % all.length], total), of) ? 'thrown_away' : 'shown']++;
      });
    }
}

const REPEATS = 5000,
  mean = (a) => a.reduce((t, v) => t + v, 0) / a.length,
  estimates = { first: [], new: [] };
for (const [set, kinds, lengths, from] of [
  ['first', FIRST, [6, 12, 24], source(2026)],
  ['new', NEW, [6, 7, 9, 12, 18, 24, 36], source(2027)],
])
  for (const [name, next] of Object.entries(kinds))
    for (const length of lengths) {
      const off = { chosen: [], last: [], average: [] };
      let held = 0;
      for (let r = 0; r < REPEATS; r++) {
        const state = {},
          series = Array.from({ length: length + 1 }, (_, i) => Math.max(0, next(i, state, from))),
          actual = series.pop(),
          f = forecast(series);
        held += actual >= f.low && actual <= f.high;
        off.chosen.push(Math.abs(actual - f.amount));
        off.last.push(Math.abs(actual - series.at(-1)));
        off.average.push(Math.abs(actual - mean(series.slice(-3))));
      }
      estimates[set].push({
        series: name,
        months: length,
        range_held: held / REPEATS,
        ...Object.fromEntries(Object.entries(off).map(([k, v]) => [`average_miss_${k}`, Math.round(mean(v))])),
      });
    }
const spent = all.slice(1).map((m) => analyse(list, m).spent),
  shares = (rows) => rows.map((r) => r.range_held),
  out = {
    about: 'Comments and series are made up by a program. No model wrote a comment, and no real spending was used.',
    months: sets.length,
    figures: sets.flat().length,
    comments,
    new_figures: { months: months(SPENDING).length - 1, categories_compared: about },
    new_comments: fresh,
    repeats: REPEATS,
    estimates: estimates.first,
    new_estimates: estimates.new,
    range_held: Object.fromEntries(
      Object.entries(estimates).map(([k, rows]) => [
        k,
        {
          lowest: Math.min(...shares(rows)),
          highest: Math.max(...shares(rows)),
          average: Number(mean(shares(rows)).toFixed(4)),
        },
      ]),
    ),
    example: { months: spent, estimate: forecast(spent) },
  };
fs.writeFileSync(new URL('results.json', import.meta.url), `${JSON.stringify(out, null, 2)}\n`);
console.log(`${out.figures} figures from ${out.months} months of the made-up example`);
console.table(comments);
console.table(fresh.right);
console.table(fresh.wrong);
console.table(estimates.first);
console.table(estimates.new);
console.log(JSON.stringify(out.range_held));
console.log(JSON.stringify(out.example));
