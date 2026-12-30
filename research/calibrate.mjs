// How much wider the range has to be when there are few past misses. Usage: node research/calibrate.mjs
// Uses only the first series. Writes calibration.json. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import fs from 'node:fs';
import { SHARE, WIDER, forecast } from '../public/forecast.js';
import { FIRST, source } from './series.mjs';
const REPEATS = 20000,
  from = source(7),
  rows = [];
for (const tests of [3, 4, 5, 6])
  for (const [name, next] of Object.entries(FIRST)) {
    const needed = [];
    for (let r = 0; r < REPEATS; r++) {
      const state = {},
        series = Array.from({ length: tests + 4 }, (_, i) => Math.max(0, next(i, state, from))),
        actual = series.pop(),
        f = forecast(series),
        plain = (f.high - f.amount) / (WIDER[tests] ?? 1);
      needed.push(Math.abs(actual - f.amount) / plain);
    }
    needed.sort((a, b) => a - b);
    rows.push({ tests, series: name, factor_needed: Number(needed[Math.floor(SHARE * REPEATS)].toFixed(2)) });
  }
const out = {
  about: 'Factor by which the past miss must be multiplied to hold the wanted share.',
  share: SHARE,
  repeats: REPEATS,
  used: WIDER,
  rows,
};
fs.writeFileSync(new URL('calibration.json', import.meta.url), `${JSON.stringify(out, null, 2)}\n`);
console.table(rows);
