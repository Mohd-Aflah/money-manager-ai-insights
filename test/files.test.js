// Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { find } from '../src/files.js';
test('the page, its documentation and its data are found', async () => {
  assert.match((await find('/')).type, /html/);
  assert.match((await find('/documentation/overview/')).type, /html/);
  assert.match((await find('/example.csv')).type, /csv/);
});
test('nothing outside the public folder can be read', async () => {
  for (const path of ['/../package.json', '/..%2fpackage.json', '/%2e%2e/package.json', '/..%5cpackage.json', '/none.js', '/kit'])
    assert.equal(await find(path), null, path);
});
