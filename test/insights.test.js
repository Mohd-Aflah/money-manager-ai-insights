import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import Anthropic from '@anthropic-ai/sdk';
import { createServer } from '../src/server.js';
import { read, months, analyse, facts, fill, refused, trusted, parseCsv } from '../public/money.js';
const head = '\uFEFFDate,Type,Amount,Currency,Account,To account,Category,Note\r\n',
  csv =
    head +
    [
      '2026-01-02,expense,100.00,AED,Bank,,Food,Gym',
      '2026-02-02,expense,100.00,AED,Bank,,Food,Gym',
      '2026-03-02,expense,105.00,AED,Bank,,Food,Gym',
      '2026-03-05,expense,50.00,AED,Bank,,Fun,"Film, ""big"" screen"',
      '2026-03-01,income,1000.00,AED,Bank,,Pay,',
      '2026-03-09,transfer,900.00,AED,Bank,Cash,,',
    ].join('\r\n');
test('quoted commas and quotes are read', () =>
  assert.deepEqual(parseCsv('a,"b, ""c"""\r\n1,2'), [
    ['a', 'b, "c"'],
    ['1', '2'],
  ]));
test('figures are right, and transfers are not spending', () => {
  const { list, currency } = read(csv),
    a = analyse(list, '2026-03');
  assert.equal(currency, 'AED');
  assert.equal(a.spent, 155);
  assert.equal(a.usualSpent, 100);
  assert.equal(a.left, 845);
  assert.deepEqual(a.categories, [
    { name: 'Food', now: 105, usual: 100 },
    { name: 'Fun', now: 50, usual: 0 },
  ]);
  assert.deepEqual(a.repeating, [{ note: 'Gym', category: 'Food', amount: 105 }]);
});
test('the JSON backup gives the same figures as the CSV', () => {
  const data = {
    settings: { currency: 'AED' },
    accounts: [],
    categories: [{ id: 'a', name: 'Food' }],
    transactions: [{ date: '2026-01-02', type: 'expense', amount: 100, categoryId: 'a', note: 'Gym' }],
  };
  assert.deepEqual(
    read(JSON.stringify({ app: 'money-manager', format: 3, data })),
    read(head + '2026-01-02,expense,100.00,AED,Bank,,Food,Gym'),
  );
});
test('months without transactions still count', () =>
  assert.deepEqual(months([{ date: '2025-11-02' }, { date: '2026-02-02' }]), [
    '2025-11',
    '2025-12',
    '2026-01',
    '2026-02',
  ]));
test('other files are refused', () => {
  assert.throws(() => read('hello'), /Money Manager/);
  assert.throws(() => read('{"a":1}'), /Money Manager/);
  assert.throws(() => read(head), /no income/);
});
test('notes and accounts are never in what is sent', () =>
  assert.doesNotMatch(JSON.stringify(facts(analyse(read(csv).list, '2026-03'))), /Gym|Film|Bank|2026/));
const f = [{ id: 'f1', label: 'x', value: 1, kind: 'money' }];
test('tips with invented numbers or codes are dropped', () =>
  assert.equal(
    trusted(
      [
        { title: 'Ok', text: 'Spent {f1}.' },
        { title: 'No', text: 'Spent {f1}, up 20%.' },
        { title: 'No', text: '{f9}' },
        { title: 'No', text: 'Nothing.' },
      ],
      f,
    ).length,
    1,
  ));
test('the example file works', () => {
  const { list } = read(fs.readFileSync(new URL('../public/example.csv', import.meta.url), 'utf8'));
  assert.equal(months(list).length, 10);
  assert.ok(facts(analyse(list, '2026-11')).length < 80);
});
let reply,
  code = 200;
const fake = http.createServer(async (q, r) => {
  for await (const _ of q);
  if (code !== 200)
    return r
      .writeHead(code, { 'content-type': 'application/json' })
      .end('{"type":"error","error":{"type":"x","message":"x"}}');
  r.writeHead(200, { 'content-type': 'text/event-stream' });
  for (const o of [
    {
      type: 'message_start',
      message: {
        id: 'm',
        type: 'message',
        role: 'assistant',
        model: 'x',
        content: [],
        stop_reason: null,
        usage: { input_tokens: 1, output_tokens: 1 },
      },
    },
    { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
    { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: JSON.stringify({ tips: reply }) } },
    { type: 'content_block_stop', index: 0 },
    { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 1 } },
    { type: 'message_stop' },
  ])
    r.write(`event: ${o.type}\ndata: ${JSON.stringify(o)}\n\n`);
  r.end();
});
const listen = (s) => new Promise((r) => s.listen(0, '127.0.0.1', () => r(s.address().port))),
  app = createServer(
    new Anthropic({ apiKey: 'test', maxRetries: 0, baseURL: `http://127.0.0.1:${await listen(fake)}` }),
  ),
  base = `http://localhost:${await listen(app)}`;
test.after(() => {
  for (const s of [app, fake]) {
    s.close();
    s.closeAllConnections();
  }
});
const post = (b) => fetch(base + '/api/advise', { method: 'POST', body: JSON.stringify(b) });
test('the server returns only checked tips', async () => {
  reply = [
    { title: 'A', text: '{f1}' },
    { title: 'B', text: '99' },
  ];
  assert.deepEqual(await (await post({ facts: f })).json(), { tips: [reply[0]], dropped: 1 });
  reply = [reply[1]];
  assert.equal((await post({ facts: f })).status, 422);
  assert.equal((await post({ facts: [{ id: '<x>' }] })).status, 422);
});
test('a rejected key is explained, and the example is served', async () => {
  code = 401;
  assert.match((await (await post({ facts: f })).json()).error, /ANTHROPIC_API_KEY/);
  assert.equal((await fetch(base + '/example.csv')).status, 200);
});
test('a refused comment says why, and a good one gets its amounts', () => {
  const list = [{ id: 'f1', label: 'Food: spent this month', value: 105, kind: 'money' }];
  assert.equal(refused('Food cost {f1}.', list), null);
  assert.match(refused('Food cost {f1}, save 20.', list), /digit/);
  assert.match(refused('Food may reach {f9}.', list), /code f9/);
  assert.match(refused('Food {f1} {oops.', list), /bracket/);
  assert.match(refused('Too much food.', list), /no figure/);
  assert.equal(fill('Food cost {f1}.', list, 'USD'), 'Food cost $105.00.');
});
