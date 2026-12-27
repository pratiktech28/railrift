import test from 'node:test';
import assert from 'node:assert/strict';
import { gate, low, high, cruise, spacing, award, booster } from '../upgrades.js';

test('checkpoint awards and booster rotation', () => {
  assert.equal(award(1, false), 20);
  assert.equal(award(1, true), 35);
  assert.equal(award(5, false), 80);
  assert.equal(award(10, true), 95);
  assert.deepEqual(Array.from({length:11}, (_, i) => booster(i)),
    [null,null,'magnet',null,'shield',null,'turbo',null,'double',null,'magnet']);
});

test('10,000 gates leave a playable coin route and time to recover', () => {
  const counts = new Map();
  for (let seed = 0; seed < 100; seed++) {
    let value = seed, lane = 0, z = 37;
    const random = () => ((value = (Math.imul(value,1664525)+1013904223) >>> 0) / 4294967296);
    for (let row = 0; row < 100; row++) {
      const {block,to,a} = gate(row,lane,z,random);
      const lanes = new Map(block.map(([kind,x]) => [x,kind]));
      assert.equal(block.length, lanes.size);
      assert.ok(Math.abs(to) <= 1 && Math.abs(to-lane) <= 1);
      if (to === lane) {
        assert.equal(lanes.get(to), a);
        assert.ok(low(a) || high(a));
      } else {
        assert.equal(a, 'change');
        assert.equal(lanes.has(to), false);
      }
      for (const [kind] of block) counts.set(kind,(counts.get(kind) || 0)+1);
      const gap = spacing(row,z,random);
      // At the higher speed of the next gate, a jump still finishes in time.
      assert.ok(gap / cruise(z+gap) > .96);
      assert.ok(gap > 11 + 4*2.08);
      z += gap;
      lane = to;
    }
  }
  assert.ok(counts.get('works') > 100 && counts.get('shutter') > 100);
  assert.ok(low('works') && high('shutter'));
});
