// Comments from the local model, against a stand-in for Ollama. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Local } from '../src/local.js';
import { createServer } from '../src/server.js';
import { how, listen, standIn } from '../standin/ollama.js';
let reply;
const ollama = await standIn(() => reply),
  app = createServer(new Local({ host: ollama.host, model: 'ministral-3:3b' })),
  base = (await listen(app)).replace('127.0.0.1', 'localhost'),
  facts = [{ id: 'f1', label: 'Food: spent this month', value: 105, kind: 'money' }],
  post = async (more) => {
    const r = await fetch(base + '/api/advise', {
      method: 'POST',
      body: JSON.stringify({ facts, currency: 'AED' }),
      ...more,
    });
    return [r.status, await r.json()];
  };
test.after(() => {
  ollama.close();
  app.close();
  app.closeAllConnections();
});
test('the number check throws away what the local model made up', async () => {
  const good = { title: 'Food', text: 'Food cost {f1}.' };
  reply = {
    tips: [
      good,
      { title: 'Save 20', text: '{f1}' },
      { title: 'Food', text: '{f9}' },
      { title: 'Food', text: 'Too much.' },
    ],
  };
  assert.deepEqual(await post(), [200, { tips: [good], dropped: 3 }]);
  reply = { tips: [{ title: 'Food', text: 'It cost 105.' }] };
  const [status, r] = await post();
  assert.equal(status, 422);
  assert.match(r.error, /number check/);
});
test('the local model sees only codes, names and totals', async () => {
  reply = { tips: [{ title: 'Food', text: '{f1}' }] };
  await post();
  assert.deepEqual(JSON.parse(ollama.chats.at(-1).messages[1].content), { currency: 'AED', figures: facts });
  assert.match(ollama.chats.at(-1).messages[0].content, /Never write a digit or an amount in words yourself/);
});
test('a wrong form, a cut reply and a missing model are explained', async () => {
  reply = { tips: [{ title: 'Food' }] };
  assert.match((await post())[1].error, /wrong form/);
  reply = how({ text: '{"tips":[', reason: 'length' });
  assert.match((await post())[1].error, /cut off/);
  const other = createServer(new Local({ host: ollama.host, model: 'none:1b' })),
    there = (await listen(other)).replace('127.0.0.1', 'localhost');
  assert.match((await (await fetch(there + '/api/ai')).json()).problem, /ollama pull none:1b/);
  other.close();
  other.closeAllConnections();
});
test('leaving the page stops the local model', async () => {
  const stop = new AbortController(),
    n = ollama.chats.length,
    before = ollama.state.closed;
  reply = how({ text: '{"ti', wait: true });
  const left = post({ signal: stop.signal });
  while (ollama.chats.length === n) await new Promise((r) => setTimeout(r, 5));
  stop.abort();
  await assert.rejects(left);
  for (let i = 0; i < 100 && ollama.state.closed === before; i++) await new Promise((r) => setTimeout(r, 10));
  assert.equal(ollama.state.closed, before + 1);
});
