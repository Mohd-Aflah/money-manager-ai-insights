// Estimates next month's spending and says how far off it would have been. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
const WINDOW = 3,
  MIN_TESTS = 3;
/** The share of next months that the range should hold. */
export const SHARE = 0.8;
/** With very few past misses even the largest is too small. Measured on made-up series in research/calibrate.mjs. */
export const WIDER = { 3: 1.3, 4: 1.1 };
const mean = (a) => a.reduce((t, v) => t + v, 0) / a.length;
const middle = (a) => {
  const s = a.toSorted((x, y) => x - y),
    h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};
const METHODS = {
  'the last month': (past) => past.at(-1),
  [`the average of the last ${WINDOW} months`]: (past) => mean(past.slice(-WINDOW)),
};

/** How far off a method was each time, using only the months before the one it guessed. */
export const misses = (totals, method) =>
  totals.slice(WINDOW).map((actual, i) => Math.abs(actual - method(totals.slice(0, i + WINDOW))));

/** The past miss that a new one stays under with the wanted share, if they are alike. */
export function reach(off) {
  const place = Math.min(off.length, Math.ceil(SHARE * (off.length + 1)));
  return off.toSorted((a, b) => a - b)[place - 1] * (WIDER[off.length] ?? 1);
}

/** `totals` are whole months, oldest first. Returns null when there are too few to test the estimate. */
export function forecast(totals) {
  if (totals.length < WINDOW + MIN_TESTS) return null;
  const tried = Object.entries(METHODS)
      .map(([name, method]) => ({ name, method, off: misses(totals, method) }))
      .sort((a, b) => mean(a.off) - mean(b.off)),
    { name, method, off } = tried[0],
    amount = method(totals),
    wide = reach(off);
  return {
    amount: Math.round(amount),
    low: Math.max(0, Math.round(amount - wide)),
    high: Math.round(amount + wide),
    typicalMiss: Math.round(middle(off)),
    tests: off.length,
    share: SHARE,
    name,
    // Every method that was tried, the best first, for the page to show.
    tried: tried.map((t) => ({
      name: t.name,
      average: Math.round(mean(t.off)),
      worst: Math.round(Math.max(...t.off)),
    })),
  };
}
