// The words around the figures, and the range of the estimate. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { refused } from '../public/money.js';
import { forecast, reach } from '../public/forecast.js';
const f = (id, label, value, kind = 'money') => ({ id, label, value, kind }),
  list = [
    f('t', 'Total spent this month', 6000),
    f('tu', 'Usual total spending', 5000),
    f('tp', 'Total spending rise above usual', 20, 'percent'),
    f('i', 'Income this month', 9000),
    f('l', 'Income left after spending', 3000),
    f('e', 'Eating out: spent this month', 900),
    f('eu', 'Eating out: usual amount', 600),
    f('ea', 'Eating out: amount above usual', 300),
    f('ep', 'Eating out: percent above usual', 50, 'percent'),
    f('b', 'Bills: spent this month', 400),
    f('bu', 'Bills: usual amount', 500),
    f('ba', 'Bills: amount below usual', 100),
    f('r', 'Rent: spent this month', 3200),
    f('ru', 'Rent: usual amount', 3200),
    f('n', 'Number of repeating payments', 4, 'count'),
    f('rs', 'Repeating payments in total', 3300),
  ],
  shown = (...all) => all.forEach((c) => assert.equal(refused(c, list), null, c)),
  thrown = (why, ...all) => all.forEach((c) => assert.match(refused(c, list) ?? 'shown', why, c));
test('ordinary right comments are shown', () =>
  shown(
    'Eating out cost {e}, which is {ea} more than usual.',
    'Eating out rose to {e} this month, {ep} above your usual {eu}.',
    'Bills fell. Bills came to {b}, against a usual {bu}.',
    'You earned {i} and {l} was left after spending.',
    'Bills were lower than usual. They cost {b}. You could move a part of this to savings.',
    'Eating out took {e}. Try to cook at home two evenings a week.',
    'You have {n} repeating payments. Together your repeating payments cost {rs} each month.',
    'Rent is the largest cost. Rent took {r}, the same as usual.',
  ));
test('digits of every script are found', () =>
  thrown(
    /digit/,
    'Bills cost {b}, up २०%.',
    'Bills cost {b}, up ٢٠.',
    'Bills cost {b}, up ５.',
    'Bills cost {b}, ½ of rent.',
  ));
test('amounts in words are found, and harmless numbers are not', () => {
  thrown(
    /in words/,
    'Bills cost {b}, twice the rent.',
    'Bills cost {b}, twenty dirhams a day.',
    'Bills cost {b}, one percent.',
  );
  thrown(/in words/, 'Bills cost {b}, half of it for water.', 'Bills cost {b}, a tenfold rise.');
  thrown(/script/, 'Bills cost {b}, जो दोगुना है.');
  shown('Bills cost {b}, spread over four payments.');
});
test('the direction must fit the figures', () => {
  thrown(
    /wrong way/,
    'Eating out fell to {e}.',
    'Bills rose by {ba}.',
    'Total spending fell by {tp}.',
    'Eating out cost {e}, less than usual.',
  );
  thrown(/no more|no change|none/, 'Rent rose to {r}.');
  thrown(/not so/, 'Eating out cost {e}, the same as usual.');
  thrown(/not clear/, 'Bills did not fall at {b}.');
  thrown(/largest/, 'Eating out is the largest cost at {e}.');
});
test('a figure must stand beside its own name and say what it is', () => {
  thrown(/another name/, 'Eating out cost {b}.');
  thrown(/without naming/, 'Restaurants took {e}.');
  thrown(/usual/, 'Eating out cost {eu}.', 'Your usual eating out is {e}.');
  thrown(/change/, 'Eating out cost {ea}.', 'Eating out rose by {e}.');
  thrown(/saying so/, 'You spent {i}.', 'Income was {t}.');
  thrown(/count/, 'You have {rs} repeating payments.', 'Repeating payments cost {n} in total.');
  thrown(/another time/, 'Bills fell from last month to {b}.');
});
test('codes cannot be joined into a figure that the program never worked out', () => {
  // {n}{n} would be shown as 44, and {rs}{n} as an amount with one more digit.
  thrown(
    /joins/,
    'You have {n}{n} repeating payments.',
    'You have {n},{n}{n}{n} repeating payments.',
    'Together your repeating payments cost {rs}{n} each month.',
    'Your repeating payments could reach {n}k each month.',
    'You have {n}teen repeating payments.',
  );
  shown(
    'Eating out cost {e} ({ea} more than usual).',
    'Eating out: {e}, which is {ea} more than usual.',
    'Eating out cost "{e}", {ep} above your usual {eu}.',
  );
});
test('a category name may hold a number word or another script', () => {
  const own = [f('a', 'Third Place: spent this month', 10), f('c', 'किराया: spent this month', 20)];
  assert.equal(refused('Third Place cost {a}. किराया cost {c}.', own), null);
});
test('the range takes the past miss that fits the promised share, and more with few tests', () => {
  assert.equal(reach([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), 9);
  assert.ok(reach([10, 20, 30]) > 30);
  const g = forecast([100, 110, 90, 105, 95, 100, 120, 100]);
  assert.equal(g.share, 0.8);
  assert.ok(g.low <= g.amount && g.amount <= g.high);
});
