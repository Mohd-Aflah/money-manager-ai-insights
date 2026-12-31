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
test('six months are the fewest that give an estimate, and it is tested three times', () => {
  const f = forecast([100, 100, 100, 100, 100, 100]);
  assert.deepEqual([f.amount, f.low, f.high, f.typicalMiss, f.tests], [100, 100, 100, 0, 3]);
});
test('both methods are listed with their misses, the better one first', () => {
  const f = forecast([100, 200, 300, 400, 500, 600]);
  assert.deepEqual(f.tried, [
    { name: 'the last month', average: 100, worst: 100 },
    { name: 'the average of the last 3 months', average: 200, worst: 200 },
  ]);
  // Three past misses of 100 are few, so the range is made 1.3 times as wide.
  assert.deepEqual([f.low, f.high], [470, 730]);
});
test('the typical miss is the middle one, and amounts are given in whole units', () => {
  // The last month was off by 0.4, 10.2, 0.2 and 30.6.
  const f = forecast([50, 50, 50, 50.4, 60.6, 60.4, 91]);
  assert.deepEqual([f.name, f.amount, f.typicalMiss, f.tests], ['the last month', 91, 5, 4]);
});

