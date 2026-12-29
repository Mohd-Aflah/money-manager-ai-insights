import test from 'node:test';
import assert from 'node:assert/strict';
import { forecast, misses } from '../public/forecast.js';

test('too few months give no estimate', () => assert.equal(forecast([100, 110, 90, 100, 120]), null));
test('steady noise is averaged, and a steady climb follows the last month', () => {
  assert.match(forecast([100, 200, 100, 200, 100, 200, 100, 200]).name, /average/);
  const climb = forecast([100, 200, 300, 400, 500, 600]);
  assert.deepEqual([climb.name, climb.amount, climb.typicalMiss], ['the last month', 600, 100]);
});
test('each past guess uses only earlier months', () => {
  const seen = [];
  misses([1, 2, 3, 4, 5], (past) => seen.push([...past]));
  assert.deepEqual(seen, [
    [1, 2, 3],
    [1, 2, 3, 4],
  ]);
});
test('the range covers every past miss and never goes below zero', () => {
  const f = forecast([10, 10, 10, 500, 10, 10, 10]);
  assert.equal(f.low, 0);
  assert.ok(f.high >= f.amount + 490);
});
