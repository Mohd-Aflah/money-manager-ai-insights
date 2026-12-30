// Random monthly series for the estimate. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
/** A repeatable random number source, so every run gives the same table. */
export function source(seed) {
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { random, normal: () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random()) };
}
/** Each gives the spending of month i, around 5,000. `state` belongs to one series. The range was set on these. */
export const FIRST = {
  'steady, with noise': (_, __, { normal }) => 5000 + 500 * normal(),
  'slow rise, with noise': (i, _, { normal }) => 5000 + 150 * i + 500 * normal(),
  'steps up and down that stay': (_, state, { normal }) => (state.level = (state.level ?? 5000) + 400 * normal()),
  'steady, with a large cost in one month of ten': (_, __, { random, normal }) =>
    5000 + 500 * normal() + (random() < 0.1 ? 4000 : 0),
};
/** Written after the range was changed, and before they were run for the first time. Not changed since. */
export const NEW = {
  'seasons, with noise': (i, state, { random, normal }) => {
    state.start ??= random() * 12;
    return 5000 + 900 * Math.sin((2 * Math.PI * (i + state.start)) / 12) + 400 * normal();
  },
  'many small months and a few very large ones': (_, __, { normal }) => 4000 * Math.exp(0.5 * normal()),
  'months that resemble the one before': (_, state, { normal }) =>
    5000 + (state.gap = 0.7 * (state.gap ?? 0) + 400 * normal()),
  'a yearly bill of 3,000': (i, state, { random, normal }) => {
    state.month ??= Math.floor(random() * 12);
    return 5000 + 400 * normal() + (i % 12 === state.month ? 3000 : 0);
  },
  'spending that varies more each month': (i, _, { normal }) => 5000 + (200 + 60 * i) * normal(),
  'one jump to a new level': (i, state, { random, normal }) => {
    state.when ??= Math.floor(random() * 25);
    return (i < state.when ? 4500 : 6000) + 400 * normal();
  },
};
