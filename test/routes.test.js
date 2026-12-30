import test from 'node:test';
import assert from 'node:assert/strict';
import { cruise, gate, high, low } from '../upgrades.js';

function sequence(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

test('the coin route stays reachable through 10,000 obstacle rows', () => {
  const hazards = new Set();
  for (let seed = 1; seed <= 50; seed++) {
    const rng = sequence(seed);
    let lane = 0;
    for (let row = 0; row < 200; row++) {
      const distance = 37 + row * 30;
      const { to, block, a } = gate(row, lane, distance, rng);
      const context = 'seed ' + seed + ', row ' + row;
      assert.ok([-1, 0, 1].includes(to) && Math.abs(to - lane) <= 1, context);
      assert.equal(new Set(block.map(item => item[1])).size, block.length, context);
      for (const [kind, track, z] of block) {
        hazards.add(kind);
        assert.ok([-1, 0, 1].includes(track), context);
        assert.equal(z, distance, context);
      }
      const obstacle = block.find(item => item[1] === to);
      if (a === 'change') {
        assert.notEqual(to, lane, context);
        assert.equal(obstacle, undefined, context);
      } else {
        assert.equal(to, lane, context);
        assert.ok(low(a) || high(a), context);
        assert.equal(obstacle?.[0], a, context);
      }
      lane = to;
    }
  }
  for (const kind of ['jump','pipes','slide','laser','train','express','crate']) {
    assert.ok(hazards.has(kind), kind);
  }
});

test('base speed ramps up without exceeding the cruising limit', () => {
  let previous = cruise(0);
  assert.equal(previous, 12.7);
  for (let distance = 50; distance <= 10000; distance += 50) {
    const speed = cruise(distance);
    assert.ok(speed > previous && speed <= 29, distance + ' m');
    previous = speed;
  }
  assert.ok(previous > 28.9);
});
