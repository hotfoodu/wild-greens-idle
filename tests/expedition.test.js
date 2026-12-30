import test from 'node:test';
import assert from 'node:assert/strict';
import {
  freshState,
  bagCount,
  capacity,
  harvest,
  ensureField,
  digSeconds,
  buyTool,
  regrow,
  offline,
  TOOLS,
} from '../dist/engine.js';
import { Expedition, findHabitat } from '../dist/expedition.js';
import { MARKET, SPAWN, walkable, segmentClear, findPath } from '../dist/navigation.js';
import { TRAILS } from '../dist/trails.js';
import { WILDLIFE } from '../dist/wildlife.js';
import { decode, encode } from '../dist/storage.js';
const runUntil = (run, predicate, seconds = 18, controls = {}, dt = 0.05) => {
  for (let n = 0; n <= seconds / dt; n++) {
    if (predicate()) return;
    run.advance(dt, controls);
  }
  assert.fail(
    'Never reached goal. ' +
      JSON.stringify({
        p: run.s.player,
        scene: run.s.scene,
        basket: bagCount(run.s),
        aim: run.aim,
        remaining: run.path.length,
      }),
  );
};
function state(scene = 0, tool = 0) {
  const s = freshState();
  s.ownedScenes = [0, 1, 2, 3, 4];
  s.ownedTools = TOOLS.map((_, i) => i);
  s.scene = scene;
  s.tool = tool;
  return s;
}

test('first six: real timed harvest, no unearned credit, walking sale, no duplicate income', () => {
  const s = freshState(),
    ex = new Expedition(s);
  assert.equal(ex.seek(), true);
  assert.equal(ex.active.length, 1);
  ex.advance(1);
  assert.equal(s.cut, 0);
  runUntil(ex, () => s.cut === 6, 40, { chain: true });
  assert.equal(s.guide.step, 2);
  assert.equal(s.coins, 0);
  assert.equal(ex.sell(), false);
  assert.equal(ex.home(), true);
  runUntil(ex, () => s.coins > 0);
  assert.equal(s.fair.pantry[0][0], 6);
  assert.equal(s.guide.step, 3);
  const paid = s.coins;
  assert.equal(ex.sell(), false);
  assert.equal(s.coins, paid);
});
test('interrupted dig survives a move and a save. Optional timing is single-use per batch', () => {
  const s = freshState(),
    ex = new Expedition(s);
  s.fair.sales = 1;
  const plant = ex.nearest(),
    p = ex.field[plant];
  ex.start(plant);
  ex.advance(0.6);
  assert.equal(ex.assist(), false);
  ex.advance(0.82);
  const progress = p.work;
  ex.advance(0.08, { x: 1 });
  assert.equal(ex.active.length, 0);
  assert.equal(p.work, progress);
  const e = new Expedition(decode(encode(s)));
  e.start(plant);
  runUntil(e, () => e.active.length > 0);
  assert.equal(e.timing.open, true);
  assert.equal(e.assist(), true);
  assert.equal(e.assist(), false);
  assert.equal(e.s.fair.finesse, 1);
  assert.ok(e.field[plant].work >= progress + 0.159);
  runUntil(e, () => e.s.cut === 1, 1);
  assert.equal(e.timing, null);
  assert.equal(e.field[plant].growth, 0);
  assert.equal(bagCount(e.s), 1);
});
test('tapping on an immature plant preserves the active order and does not reset regrowth', () => {
  const s = freshState(),
    ex = new Expedition(s);
  ex.seek();
  ex.advance(0.35);
  const id = ex.aim,
    p = ex.field.find((p) => p.growth < 1),
    before = p.growth;
  assert.equal(ex.start(p.id), false);
  assert.equal(ex.aim, id);
  assert.equal(p.growth, before);
});
test('all five letters and wildlife viewpoints are reachable by walking from the market', () => {
  for (const [id, entry] of TRAILS.entries()) {
    const s = state(id);
    s.fair.step = 1;
    Object.assign(s.player, MARKET);
    const ex = new Expedition(s);
    assert.equal(ex.discover(), false);
    assert.equal(ex.explore(), true);
    runUntil(ex, () => s.fair.trails.records[id].open, 28);
    assert.equal(ex.explore(), false);
    assert.ok(Math.hypot(s.player.x - entry.x, s.player.z - entry.z) < 0.1);
    const [x, z] = WILDLIFE[id].watch;
    assert.ok(walkable(id, x, z));
    assert.ok(ex.to({ x, z }));
    runUntil(ex, () => !ex.path.length, 25);
    assert.ok(Math.hypot(s.player.x - x, s.player.z - z) < 0.1);
  }
});
test('a helper picking the last plant during return does not cancel the walk or sell remotely', () => {
  const s = freshState();
  s.levels.drone = 2;
  const ex = new Expedition(s);
  for (let i = 0; i < capacity(s) - 1; i++) harvest(s, 0);
  ex.field[0].work = 0.997;
  assert.ok(ex.home());
  ex.advance(0.02);
  assert.ok(ex.full);
  assert.ok(ex.returning);
  assert.equal(s.coins, 0);
  runUntil(ex, () => s.fair.sales > 0);
  assert.ok(ex.near);
  assert.equal(s.fair.sales, 1);
  assert.equal(bagCount(s), 0);
  assert.ok(s.coins >= capacity(s) * 6);
  assert.equal(s.fair.manual, 0);
});
test('an item reserved for a player walking to it cannot be consumed by a helper', () => {
  const s = state();
  s.levels.drone = 2;
  const ex = new Expedition(s);
  for (const p of ex.field) {
    p.growth = 0;
    p.work = 0;
  }
  const target = ex.positions.find((p) => p.x < -14 && p.z < 0);
  ex.field[target.id].growth = 1;
  assert.ok(ex.start(target.id));
  runUntil(ex, () => ex.active.includes(target.id), 19);
  assert.equal(s.cut, 0);
  runUntil(ex, () => s.cut === 1);
  assert.equal(s.fair.manual, 1);
});
test('a full early basket waits, a tea stall returns it, later automatic trips still require a walk', () => {
  const s = freshState(),
    ex = new Expedition(s);
  s.fair.step = 3;
  s.fair.tracked = false;
  const auto = { chain: true };
  runUntil(ex, () => ex.full, 95, auto);
  ex.advance(0.1, auto);
  assert.equal(s.coins, 0);
  assert.equal(ex.returning, false);
  s.fair.step = 4;
  ex.advance(0.1, auto);
  assert.equal(s.coins, 0);
  assert.ok(ex.returning);
  runUntil(ex, () => s.fair.sales === 1, 20, auto);
  assert.equal(ex.near, true);
  assert.equal(bagCount(s), 0);
  runUntil(ex, () => s.fair.sales === 2, 95, auto);
  assert.equal(s.cut, 2 * capacity(s));
  assert.equal(s.fair.sales, 2);
});
test('automatic trips turn back early when tracked ingredients are packed, but never claim the reward', () => {
  const s = state(2, 3);
  s.earned = 7200;
  s.fair.step = 4;
  s.fair.pantry[2][8] = 9;
  s.fair.pantry[2][1] = 7;
  const ex = new Expedition(s);
  harvest(s, 1);
  assert.ok(ex.orderPacked());
  ex.advance(0.05, { chain: true });
  assert.ok(ex.returning);
  runUntil(ex, () => s.fair.sales > 0, 15, { chain: true });
  assert.equal(s.fair.pantry[2][1], 8);
  assert.equal(s.fair.step, 4);
});
test('once crops are exhausted, the tea route waits for regrowth without repeated error messages', () => {
  const s = state(2);
  s.fair.step = 4;
  const tips = [];
  const ex = new Expedition(s, (event, d) => {
    if (event === 'tip') tips.push(d);
  });
  ex.field.forEach((p) => {
    p.growth = 0.01;
    p.rolled = false;
  });
  for (let i = 0; i < 100; i++) ex.advance(0.1, { chain: true });
  assert.deepEqual(tips, []);
  assert.equal(s.cut, 0);
  assert.equal(bagCount(s), 0);
  regrow(s, 200);
  runUntil(ex, () => s.cut > 0, 22, { chain: true });
});
test('a long tool cannot reach through a fence or across a river', () => {
  for (const [scene, x, z, tx, tz] of [
    [0, -7, -2, -7, -4.3],
    [1, 6.7, 0, 12.9, 0],
  ]) {
    const s = state(scene, 6),
      ex = new Expedition(s);
    Object.assign(s.player, { x, z });
    Object.assign(ex.positions[0], { x: tx, z: tz });
    assert.ok(!segmentClear(s.scene, s.player, ex.positions[0]));
    assert.deepEqual(
      ex.batchFor(0, s.player).filter((i) => i === 0),
      [],
    );
    assert.ok(ex.start(0));
    assert.ok(ex.path.length > 0);
    runUntil(ex, () => ex.active.includes(0), 20);
    assert.ok(segmentClear(s.scene, s.player, ex.positions[0]));
  }
});
test('driving, cancellation and empty movement never harvest a plant twice', () => {
  const s = state(0, 6);
  s.levels.basket = 1;
  const ex = new Expedition(s);
  regrow(s, 200);
  for (let i = 0; i < 100; i++) ex.advance(0.025, { x: -1, hold: true });
  ex.cancel();
  const cut = s.cut;
  assert.ok(cut > 0 && cut <= capacity(s));
  assert.equal(s.fair.manual, cut);
  ex.advance(0.05);
  assert.equal(s.cut, cut);
  assert.equal(ex.field.filter((p) => p.growth < 1).length, cut);
});
test('a day away cannot stack income or erase time by moving a clock backwards', () => {
  const s = freshState();
  s.savedAt = 10000;
  s.levels.sheep = 1;
  s.fair.step = 4;
  ensureField(s);
  assert.equal(offline(s, 1000), 0);
  assert.equal(s.savedAt, 10000);
  assert.equal(offline(s, 10000 + 86400000), capacity(s));
  assert.equal(s.coins, 0);
  assert.equal(offline(s, 10000 + 86400000), 0);
  assert.equal(s.fair.sales, 0);
});

test('the field guide checks income, shows a locked map and cannot silently pay or cut another species', () => {
  const s = freshState(),
    ex = new Expedition(s);
  s.coins = 123000;
  assert.equal(findHabitat(s, 5).remaining, 70);
  assert.deepEqual(findHabitat(s, 3), { kind: 'map', scene: 1 });
  assert.equal(ex.forage(3), false);
  assert.equal(s.coins, 123000);
  assert.equal(s.scene, 0);
  s.earned = 5100;
  for (const p of ex.field) {
    p.type = 0;
    p.growth = 1;
  }
  assert.equal(findHabitat(s, 1).kind, 'absent');
  assert.equal(ex.forage(1), false);
  assert.equal(ex.aim, null);
  ex.field[2].type = 1;
  ex.field[2].growth = 0.5;
  assert.deepEqual(findHabitat(s, 1), { kind: 'growing', scene: 0, secs: 33 });
  assert.equal(ex.forage(1), false);
  regrow(s, 34);
  assert.equal(findHabitat(s, 1).ripe, 1);
  assert.ok(ex.forage(1));
  assert.equal(ex.aim, 2);
  runUntil(ex, () => s.cut === 1);
  assert.equal(s.bag[0].type, 1);
});
test('the guide can travel to a known mature patch without generating fields on inspection', () => {
  const s = freshState(),
    ex = new Expedition(s);
  s.coins = s.earned = 6000;
  assert.ok(ex.travel(1));
  const cash = s.coins;
  ex.field[0].growth = 1;
  ex.field[0].type = 3;
  assert.ok(ex.travel(0));
  const before = JSON.stringify(s);
  assert.equal(findHabitat(s, 3).scene, 1);
  assert.equal(JSON.stringify(s), before);
  assert.equal(ex.forage(3), true);
  assert.equal(s.coins, cash);
  assert.equal(s.scene, 1);
  assert.equal(ex.field[ex.aim].type, 3);
  assert.deepEqual(s.ownedScenes, [0, 1]);
});
