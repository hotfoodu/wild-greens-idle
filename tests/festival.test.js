import test from 'node:test';
import assert from 'node:assert/strict';

import {
  freshState,
  harvest,
  bagValue,
  sell,
  prestige,
  ensureField,
  digSeconds,
  workerPower,
  TOOLS,
} from '../dist/engine.js';
import {
  VILLAGERS,
  ORDERS,
  RECIPES,
  BADGES,
  orderStatus,
  progressFor,
  claimOrder,
  dishStatus,
  suggestedDish,
  cook,
  openFestival,
  usePower,
  stamp,
  energyCost,
  advanceBuffs,
  walkFactor,
} from '../dist/festival.js';
import { TRAILS, discoverTrail, trailProgress, trailStatus, collectGift, wearGift } from '../dist/trails.js';
import { MARKET } from '../dist/navigation.js';
import { encode, decode } from '../dist/storage.js';
import { fieldLayout } from '../dist/field-layout.js';
function seasoned() {
  const s = freshState();
  s.earned = 32000;
  s.ownedScenes = [0, 1, 2, 3, 4];
  s.ownedTools = TOOLS.map((_, i) => i);
  return s;
}
function fill(s, q = orderStatus(s)) {
  for (const [type, n] of q.need) s.fair.pantry[q.scene][type] = n;
  return q;
}
function reload(s) {
  return decode(encode(s));
}

test('cross-region produce keeps its original price and shelf. Only a sale unlocks a delivery', () => {
  const s = seasoned();
  s.player = { ...MARKET };
  const credit = harvest(s, 0, 1, true) * 6;
  for (let k = 1; k < 6; k++) harvest(s, 0, 1, true);
  assert.equal(orderStatus(s).deliver, true);
  assert.equal(orderStatus(s).ready, false);
  assert.equal(claimOrder(s, 0), false);
  s.scene = 1;
  const other = harvest(s, 0, 1, true);
  assert.equal(s.bag.length, 2);
  assert.notEqual(credit / 6, other);
  const copy = reload(s);
  assert.equal(bagValue(copy), credit + other);
  const earned = copy.earned;
  assert.equal(sell(copy, MARKET), credit + other);
  assert.equal(copy.fair.pantry[0][0], 6);
  assert.equal(copy.fair.pantry[1][0], 1);
  assert.equal(claimOrder(copy, 1), false);
  assert.equal(claimOrder(copy, 0).title, ORDERS[0].title);
  assert.equal(copy.earned, earned + credit + other + ORDERS[0].coins);
  assert.equal(copy.fair.pantry[0][0], 0);
  assert.equal(copy.fair.pantry[1][0], 1);
  assert.equal(claimOrder(copy, 0), false);
});
test('ten one-time requests lead to a location-checked ending and optional cyclical orders', () => {
  let s = seasoned();
  s.playSeconds = 2941;
  s.fair.tracked = false;
  for (let i = 0; i < ORDERS.length; i++) {
    const q = fill(s);
    assert.equal(q.index, i);
    assert.equal(openFestival(s, true), false);
    assert.ok(claimOrder(s, i));
    assert.equal(s.fair.scarf, Math.floor((i + 1) / 2));
    assert.equal(claimOrder(s, i), false);
    if (i % 2 === 0) assert.equal(s.fair.tasting[Math.floor(i / 2)], 1);
    s = reload(s);
  }
  assert.equal(orderStatus(s), null);
  assert.equal(s.fair.tracked, false);
  s.scene = 4;
  assert.equal(openFestival(s, true), false);
  s.scene = 0;
  assert.equal(openFestival(s, false), false);
  assert.ok(openFestival(s, true));
  assert.equal(openFestival(s, true), false);
  assert.equal(s.fair.ending, 2941);
  const seen = new Set();
  for (let i = 0; i < 7; i++) {
    const q = fill(s);
    seen.add(q.scene);
    assert.equal(q.index, i + 10);
    assert.ok(claimOrder(s, i + 10));
    s = reload(s);
  }
  assert.equal(seen.size, 5);
  assert.equal(s.fair.repeat, 7);
  assert.equal(s.fair.step, 10);
  assert.equal(s.fair.ending, 2941);
});
test('commission requires the specified tool and local destination even with a stocked pantry', () => {
  const s = freshState();
  s.fair.step = 2;
  fill(s);
  assert.equal(orderStatus(s).tools, false);
  assert.equal(orderStatus(s).land, false);
  assert.equal(claimOrder(s, 2), false);
  s.ownedScenes.push(1);
  assert.equal(claimOrder(s, 2), false);
  s.ownedTools.push(1, 2);
  assert.ok(claimOrder(s, 2));
});
test('first tasting is free only once. Reserved ingredients require confirmation. No double spending', () => {
  const s = freshState();
  fill(s);
  claimOrder(s, 0);
  assert.equal(suggestedDish(s), 0);
  assert.ok(cook(s, 0));
  assert.equal(s.fair.pantry[0][0], 0);
  assert.equal(cook(s, 0, true), false);
  assert.equal(s.fair.cooked[0], 1);
  const before = s.fair.meal.left;
  harvest(s, 0, 0, false);
  assert.equal(s.fair.meal.left, before);
  harvest(s, 0, 0, true);
  assert.equal(s.fair.meal.left, before - 1);
  s.fair.meal = null;
  s.fair.pantry[0][0] = 15;
  assert.equal(dishStatus(s, 0).reserved, true);
  assert.equal(suggestedDish(s), -1);
  assert.equal(cook(s, 0), false);
  assert.equal(s.fair.pantry[0][0], 15);
  assert.equal(cook(s, 0, true), true);
  assert.equal(s.fair.pantry[0][0], 12);
  assert.equal(progressFor(s, 0, [[0, 15]])[0].missing, 1);
  assert.equal(s.fair.cooked[0], 2);
  assert.equal(cook(s, 1, true), false);
});
test('all five recipes modify only the promised counters and preserve sale value', () => {
  for (let id = 0; id < 5; id++) {
    const s = seasoned();
    s.fair.step = 10;
    const d = RECIPES[id],
      time = digSeconds(s, 0),
      walk = walkFactor(s);
    for (const [type, n] of d.need) s.fair.pantry[id][type] = n;
    assert.ok(cook(s, id));
    assert.ok(s.fair.pantry[id].every((n) => !n));
    assert.equal(digSeconds(s, 0), time / (id === 0 ? 1.25 : id === 3 ? 1.45 : 1));
    if (id === 1) {
      assert.ok(walkFactor(s) > walk);
      advanceBuffs(s, 179);
      assert.equal(s.fair.meal.left, 1);
      advanceBuffs(s, 2);
      assert.equal(s.fair.meal, null);
      assert.equal(walkFactor(s), walk);
    }
    const automatic = harvest(s, 0, 0, false),
      manual = harvest(s, 0, 0, true);
    assert.equal(automatic, 6);
    assert.equal(manual, id === 2 ? 8 : id === 4 ? 10 : 6);
    const total = bagValue(s);
    s.fair.meal = null;
    assert.equal(bagValue(s), total);
  }
});
test('regional powers handle no-op conditions, preserve progress and spend energy once', () => {
  for (let id = 0; id < 5; id++) {
    const s = seasoned();
    s.scene = id;
    s.fair.step = 10;
    const field = ensureField(s),
      pos = fieldLayout(id);
    for (const p of field) Object.assign(p, { growth: 1, work: 0.22, quality: 0, rolled: true });
    const energy = energyCost(s);
    assert.equal(usePower(s, field, pos), false);
    s.fair.energy[id] = energy;
    if (id === 0) {
      assert.equal(usePower(s, field, pos), false);
      assert.equal(s.fair.energy[id], energy);
      for (const p of field) Object.assign(p, { growth: 0.17, rolled: false, work: 0 });
    }
    assert.equal(usePower(s, field, pos), [16, 1, 8, 1, 5][id]);
    assert.equal(s.fair.powers[id], 1);
    assert.equal(s.fair.energy[id], 0);
    if (id === 0) assert.equal(field.filter((p) => p.growth > 0.71).length, 16);
    if (id === 1) assert.equal(s.fair.wind, 45);
    if (id === 2) assert.equal(field.filter((p) => p.quality === 1 && p.work === 0.22).length, 8);
    if (id === 3) {
      assert.equal(s.fair.amber, 28);
      harvest(s, 0, 0, false);
      assert.equal(s.fair.amber, 28);
      harvest(s, 0, 0, true);
      assert.equal(s.fair.amber, 27);
    }
    if (id === 4) assert.equal(field.filter((p) => p.quality === 2 && p.work === 0.22).length, 5);
    assert.equal(usePower(s, field, pos), false);
  }
});
test('unique errands must be found in person, then worn one at a time and survive a new spring', () => {
  let s = seasoned();
  s.fair.step = 10;
  for (let id = 0; id < 5; id++) {
    s.scene = id;
    assert.equal(discoverTrail(s, id), false);
    assert.equal(collectGift(s, id), false);
    Object.assign(s.player, { x: TRAILS[id].x, z: TRAILS[id].z });
    assert.equal(discoverTrail(s, id), true);
    assert.equal(discoverTrail(s, id), false);
    assert.equal(trailStatus(s, id).open, true);
    if (id === 0 || id === 1 || id === 4) {
      harvest(s, 0, 2, false);
      assert.equal(trailStatus(s, id).progress, 0);
      if (id === 1) {
        s.player.x = 2;
        harvest(s, 0, 1, true);
        assert.equal(trailStatus(s, 1).progress, 0);
        s.player.x = 16;
      }
      if (id === 4) {
        harvest(s, 0, 1, true);
        assert.equal(trailStatus(s, id).progress, 0);
      }
      for (let j = 0; j < TRAILS[id].goal; j++) harvest(s, 0, 2, true);
    }
    if (id === 2) {
      trailProgress(s, 'batch', 2);
      trailProgress(s, 'batch', 2);
      assert.equal(trailStatus(s, id).ready, false);
      trailProgress(s, 'batch', 6);
    }
    if (id === 3) {
      s.bag = [];
      for (const type of [2, 2, 7, 8, 10]) harvest(s, type);
      trailProgress(s, 'sell');
      assert.equal(trailStatus(s, id).progress, 4);
      harvest(s, 9);
      s.scene = 1;
      s.player = { ...MARKET };
      sell(s, MARKET);
    }
    assert.ok(trailStatus(s, id).ready);
    assert.ok(collectGift(s, id));
    assert.equal(collectGift(s, id), false);
    assert.equal(trailStatus(s, id).equipped, true);
    s = reload(s);
    assert.equal(s.fair.trails.selected, id);
  }
  const n = prestige(s);
  assert.equal(n.season, 2);
  assert.equal(n.fair.trails.selected, 4);
  assert.ok(energyCost(n) < VILLAGERS[0].cost);
  assert.ok(wearGift(n, 0));
  assert.ok(digSeconds(n, 0) < 2.4);
  assert.ok(wearGift(n, 1));
  const speed = walkFactor(n);
  assert.equal(digSeconds(n, 0), 2.4);
  assert.ok(wearGift(n, 2));
  n.levels.helper = 1;
  assert.ok(workerPower(n) > 0.36);
  assert.ok(walkFactor(n) < speed);
  assert.ok(wearGift(n, 3));
  assert.equal(harvest(n, 2, 0, true), Math.round(22 * 1.1 * 1.1));
  assert.ok(wearGift(n, -1));
  assert.equal(workerPower(n), 0.36);
  assert.equal(wearGift(n, 7), false);
});
test('scarf, data and stamps are stable across serialization and never awarded twice', () => {
  const s = seasoned();
  s.fair.step = 10;
  s.fair.scarf = 4;
  s.fair.ending = 3780;
  s.fair.finesse = 25;
  const received = stamp(s);
  assert.ok(received.length > 1);
  assert.deepEqual(stamp(s), []);
  const n = reload(s);
  assert.deepEqual(n.fair.stamps, received);
  assert.equal(n.fair.scarf, 4);
  assert.equal(n.fair.finesse, 25);
  assert.deepEqual(stamp(n), []);
  const debug = freshState();
  debug.debug = true;
  debug.fair.ending = 100;
  assert.deepEqual(stamp(debug), []);
  assert.equal(new Set(BADGES.map((b) => b[0])).size, BADGES.length);
});
