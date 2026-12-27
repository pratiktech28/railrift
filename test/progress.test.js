import assert from 'node:assert/strict';
import test from 'node:test';
import { readCounter } from '../progress.js';

test('invalid counters do not reset unrelated progress', t => {
  const data = new Map([['rr.best', '726']]);
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  const storage = { getItem: key => data.get(key) ?? null };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  assert.equal(readCounter('rr.coins'), 0);
  for (const bad of ['-10', 'Infinity', 'NaN', 'oops', '3.14', '9007199254740992']) {
    data.set('rr.coins', bad);
    assert.equal(readCounter('rr.coins'), 0);
    assert.equal(readCounter('rr.best'), 726);
  }
  data.set('rr.coins', '125');
  assert.equal(readCounter('rr.coins'), 125);
  storage.getItem = () => { throw new Error('Storage disabled'); };
  assert.equal(readCounter('rr.coins'), 0);
});
