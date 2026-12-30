// Estimates next month's spending and says how far off it would have been. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
const WINDOW = 3,
  MIN_TESTS = 3;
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

/** `totals` are whole months, oldest first. Returns null when there are too few to test the estimate. */
export function forecast(totals) {
  if (totals.length < WINDOW + MIN_TESTS) return null;
  const tried = Object.entries(METHODS)
      .map(([name, method]) => ({ name, method, off: misses(totals, method) }))
      .sort((a, b) => mean(a.off) - mean(b.off)),
    { name, method, off } = tried[0],
    amount = method(totals),
    worst = Math.max(...off);
  return {
    amount: Math.round(amount),
    low: Math.max(0, Math.round(amount - worst)),
    high: Math.round(amount + worst),
    typicalMiss: Math.round(middle(off)),
    tests: off.length,
    name,
    // Every method that was tried, the best first, for the page to show.
    tried: tried.map((t) => ({ name: t.name, average: Math.round(mean(t.off)), worst: Math.round(Math.max(...t.off)) })),
  };
}
