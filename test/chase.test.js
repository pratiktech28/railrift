import test from 'node:test';
import assert from 'node:assert/strict';
import {pursue,startGap,maxGap,recoveryTime} from '../chase.js';
function runner(speed=12.7) {
  return {speed, policeGap:startGap, policePhase:0, policeX:-.92, x:0, boost:0, crash:0, pressure:0};
}
function advance(state,seconds) {
  for (let n=0;n<Math.round(seconds*120);n++) pursue(state,1/120);
  return state.policeGap;
}
test('the officer runs from the start, trails lane changes and loses ground faster at speed',()=>{
  const slow=runner(),fast=runner(27);
  fast.x=3.25;
  advance(fast,.05);
  assert.ok(fast.policeX>-.92 && fast.policeX<2.33);
  assert.ok(fast.policePhase>0);
  const gap=advance(slow,2);
  assert.ok(gap>startGap && advance(fast,1.95)>gap);
  assert.equal(advance(fast,30),maxGap);
  assert.equal(fast.pressure,0);
});
test('a hit closes a long gap smoothly, recovery restores distance and capture ends the chase',()=>{
  const s=runner(22);
  s.policeGap=maxGap;s.pressure=1;
  assert.ok(advance(s,.1)>3 && s.policeGap<maxGap);
  assert.ok(advance(s,.9)<2);
  assert.ok(advance(s,recoveryTime-1)>6);
  assert.equal(s.pressure,0);
  s.pressure=1;s.crash=1;
  assert.ok(advance(s,.6)<.7);
});
