import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../scripts/simulate-balance.mjs';
test('normal active progression reaches every max level in roughly one hour', () => {
  const r = simulate(19731);
  assert.equal(r.completed, true);
  assert.ok(r.minutes >= 50 && r.minutes <= 70, r.minutes);
  assert.ok(r.travelMinutes > 10);
  assert.ok(r.trips > 10);
  assert.ok(r.qualityCounts.every((n) => n > 0));
});
