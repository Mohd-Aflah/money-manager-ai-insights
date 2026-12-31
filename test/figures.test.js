// The figures the program works out, at their limits.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read, parseCsv, analyse, facts, show, fill } from '../public/money.js';
const spend = (date, amount, category = 'Food', note = '') => ({ date, type: 'expense', amount, category, note }),
  earn = (date, amount) => ({ date, type: 'income', amount, category: 'Pay', note: '' }),
  head = 'Date,Type,Amount,Currency,Account,To account,Category,Note\n',
  labels = (a) => facts(a).map((f) => f.label);

test('usual is the average of the three months before, and a month without spending counts as nothing', () => {
  const list = [
    spend('2026-01-10', 400),
    spend('2026-02-10', 300),
    spend('2026-03-10', 300),
    spend('2026-05-10', 600),
    spend('2026-06-10', 50),
  ];
  // June is compared with March, April and May: (300 + 0 + 600) / 3. January and February are too far back.
  const june = analyse(list, '2026-06');
  assert.deepEqual([june.compared, june.usualSpent], [3, 300]);
  assert.deepEqual(june.categories, [{ name: 'Food', now: 50, usual: 300 }]);
  // February has only January before it.
  assert.deepEqual([analyse(list, '2026-02').compared, analyse(list, '2026-02').usualSpent], [1, 400]);
  // April had no spending, yet it can be chosen.
  assert.deepEqual([analyse(list, '2026-04').spent, analyse(list, '2026-04').usualSpent], [0, 333.33]);
});
test('the first month has nothing to compare with, so no usual figure is sent', () => {
  const a = analyse([spend('2026-01-10', 400), spend('2026-02-10', 300)], '2026-01');
  assert.deepEqual([a.compared, a.usualSpent, a.repeating], [0, null, []]);
  assert.deepEqual(a.categories, [{ name: 'Food', now: 400, usual: null }]);
  assert.deepEqual(labels(a), [
    'Total spent this month',
    'Income this month',
    'Spending beyond income',
    'Food: spent this month',
  ]);
});
test('amounts are added to the cent', () => {
  const a = analyse([spend('2026-01-01', 0.1), spend('2026-01-02', 0.2), earn('2026-01-03', 0.3)], '2026-01');
  assert.deepEqual([a.spent, a.income, a.left], [0.3, 0.3, 0]);
  const b = analyse(
    [spend('2026-01-01', 100), spend('2026-02-01', 100), spend('2026-03-01', 101), spend('2026-04-01', 1)],
    '2026-04',
  );
  assert.equal(b.usualSpent, 100.33);
});
test('the figures sent say above or below as the amounts are', () => {
  const list = [
      spend('2026-01-05', 100, 'Food'),
      spend('2026-01-06', 200, 'Fuel'),
      spend('2026-02-05', 150, 'Food'),
      spend('2026-02-06', 50, 'Fuel'),
      spend('2026-02-07', 30, 'Gifts'),
      earn('2026-02-01', 500),
    ],
    sent = facts(analyse(list, '2026-02'));
  assert.deepEqual(
    sent.map((f) => [f.label, f.value, f.kind]),
    [
      ['Total spent this month', 230, 'money'],
      ['Usual total spending', 300, 'money'],
      ['Total spending drop below usual', 23, 'percent'],
      ['Income this month', 500, 'money'],
      ['Income left after spending', 270, 'money'],
      ['Food: spent this month', 150, 'money'],
      ['Food: usual amount', 100, 'money'],
      ['Food: amount above usual', 50, 'money'],
      ['Food: percent above usual', 50, 'percent'],
      ['Fuel: spent this month', 50, 'money'],
      ['Fuel: usual amount', 200, 'money'],
      ['Fuel: amount below usual', 150, 'money'],
      ['Fuel: percent below usual', 75, 'percent'],
      // Gifts are new, so there is no usual amount to be above or below.
      ['Gifts: spent this month', 30, 'money'],
      ['Gifts: usual amount', 0, 'money'],
    ],
  );
  assert.deepEqual(
    sent.map((f) => f.id),
    sent.map((_, i) => 'f' + (i + 1)),
  );
});
test('only the twelve largest categories are sent', () => {
  const list = Array.from({ length: 14 }, (_, i) => spend('2026-01-10', i + 1, 'Category ' + (i + 1))),
    sent = labels(analyse(list, '2026-01')).filter((l) => l.endsWith(': spent this month'));
  assert.equal(sent.length, 12);
  assert.equal(sent[0], 'Category 14: spent this month');
  assert.ok(!sent.includes('Category 2: spent this month'));
});
test('a payment repeats with one each month, this month included, at nearly the same amount', () => {
  const three = (note, amounts, dates = ['2026-01-03', '2026-02-03', '2026-03-03']) =>
      amounts.map((v, i) => spend(dates[i], v, 'Bills', note)),
    list = [
      ...three('Gym', [100, 100, 110]),
      ...three('Rent', [3000, 3000, 3000]),
      ...three('Power', [100, 100, 130]),
      ...three('Coffee', [5, 5, 5]),
      spend('2026-03-20', 5, 'Bills', 'Coffee'),
      ...three('Old club', [40, 40, 40], ['2025-12-03', '2026-01-03', '2026-02-03']),
      spend('2026-01-09', 20, 'Bills', 'water'),
      spend('2026-02-09', 20, 'Bills', 'Water'),
      spend('2026-03-09', 20, 'Bills', ' WATER '),
      spend('2026-02-21', 30, 'Bills', 'New club'),
      spend('2026-03-21', 30, 'Bills', 'New club'),
      spend('2026-01-15', 60, 'Bills'),
      spend('2026-02-15', 60, 'Bills'),
      spend('2026-03-15', 60, 'Bills'),
    ],
    march = analyse(list, '2026-03');
  assert.deepEqual(
    march.repeating.map((r) => [r.note.toLowerCase(), r.amount]),
    [
      ['rent', 3000],
      ['gym', 110],
      ['water', 20],
    ],
  );
  assert.deepEqual(
    facts(march)
      .slice(-2)
      .map((f) => [f.label, f.value, f.kind]),
    [
      ['Number of repeating payments', 3, 'count'],
      ['Repeating payments in total', 3130, 'money'],
    ],
  );
  // Two months are too few to call a payment repeating.
  assert.deepEqual(
    analyse(
      list.filter((t) => t.date >= '2026-01'),
      '2026-02',
    ).repeating,
    [],
  );
});
test('the chart goes back twelve months at most', () => {
  const day = (i) => `${2025 + (i > 11)}-${String((i % 12) + 1).padStart(2, '0')}-05`,
    list = Array.from({ length: 14 }, (_, i) => spend(day(i), 10 + i)),
    history = analyse(list, '2026-02').history;
  assert.equal(history.length, 12);
  assert.deepEqual(
    [history[0], history.at(-1)],
    [
      { month: '2025-03', spent: 12 },
      { month: '2026-02', spent: 23 },
    ],
  );
});
test('rows that are not income or spending are left out, and gaps are filled in', () => {
  const { list, currency } = read(
    head +
      [
        '2026-01-02,expense,12.50,Dhs,Bank,,,',
        '2026-01-03,transfer,900.00,Dhs,Bank,Cash,,',
        '03/01/2026,expense,40.00,Dhs,Bank,,Food,',
        '2026-01-04,expense,abc,Dhs,Bank,,Food,',
        '2026-01-05,income,2000.00,Dhs,Bank,,Pay,January pay',
      ].join('\n'),
  );
  assert.deepEqual(list, [
    { date: '2026-01-02', type: 'expense', amount: 12.5, category: 'No category', note: '' },
    { date: '2026-01-05', type: 'income', amount: 2000, category: 'Pay', note: 'January pay' },
  ]);
  // A currency that is not a code of three capital letters is shown as US dollars.
  assert.equal(currency, 'USD');
});
test('a file without a needed column, or a backup that is cut off, is refused', () => {
  assert.throws(() => read('Date,Type,Amount,Currency,Category\n2026-01-02,expense,1,AED,Food'), /Money Manager/);
  assert.throws(() => read('{"app":"money-manager","data":{"transactions":['), /Money Manager/);
  assert.throws(() => read('{"transactions":[]}'), /Money Manager/);
  assert.throws(() => read(''), /Money Manager/);
});
test('a backup without the wrapper is read, and an unknown category gets a name', () => {
  const { list, currency } = read(
    JSON.stringify({
      settings: { currency: 'EUR' },
      categories: [{ id: 'a', name: 'Food' }],
      transactions: [
        { date: '2026-01-02', type: 'expense', amount: 7, categoryId: 'gone' },
        { date: '2026-01-03', type: 'expense', amount: 8, categoryId: 'a', note: 'x' },
        { date: '2026-01-04', type: 'transfer', amount: 9 },
      ],
    }),
  );
  assert.equal(currency, 'EUR');
  assert.deepEqual(list, [
    { date: '2026-01-02', type: 'expense', amount: 7, category: 'No category', note: '' },
    { date: '2026-01-03', type: 'expense', amount: 8, category: 'Food', note: 'x' },
  ]);
});
test('a note may run over two lines, and empty lines are skipped', () =>
  assert.deepEqual(parseCsv('\uFEFFa,b\n\n1,"two\nlines"\n\n,\n'), [
    ['a', 'b'],
    ['1', 'two\nlines'],
  ]));
test('each kind of figure is shown in its own form', () => {
  const list = [
    { id: 'f1', label: 'Total spent this month', value: 1234.5, kind: 'money' },
    { id: 'f2', label: 'Total spending rise above usual', value: 20, kind: 'percent' },
    { id: 'f3', label: 'Number of repeating payments', value: 4, kind: 'count' },
  ];
  assert.deepEqual(
    list.map((f) => show(f, 'USD')),
    ['$1,234.50', '20%', '4'],
  );
  assert.equal(fill('{f1} and {f1}, {f2}, {f3}.', list, 'USD'), '$1,234.50 and $1,234.50, 20%, 4.');
});
