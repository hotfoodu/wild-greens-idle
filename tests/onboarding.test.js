import test from 'node:test';
import assert from 'node:assert/strict';
import { earlyRun } from '../scripts/simulate-onboarding.mjs';

test('five guided routes reach a first purchase and varied twenty-minute milestones without gifts', () => {
  for (const seed of [19731, 31, 104729, 71231, 91823]) {
    const r = earlyRun(seed);
    assert.ok(r.firstHarvestSeconds > 2 && r.firstHarvestSeconds < 30);
    assert.ok(r.firstSaleSeconds > r.firstHarvestSeconds && r.firstSaleSeconds < 90);
    assert.ok(r.firstUpgradeSeconds >= 45 && r.firstUpgradeSeconds <= 180, JSON.stringify(r));
    assert.ok(r.tools.length >= 3 && r.tools.length <= 5);
    assert.ok(r.scenes.includes(1));
    assert.ok(r.scenes.length < 5);
    assert.equal(r.emptyWaitSeconds, 0);
    assert.ok(r.travelMinutes > 3 && r.travelMinutes < 10);
    assert.ok(r.trips > 5);
  }
});
