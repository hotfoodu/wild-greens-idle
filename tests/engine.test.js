import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CROPS,
  TOOLS,
  UPGRADES,
  PLANT_COUNT,
  freshState,
  ensureField,
  advanceDig,
  consumePlant,
  capacity,
  bagCount,
  bagValue,
  sell,
  buyTool,
  qualityOdds,
  rollQuality,
  restore,
  offline,
  regrow,
  buy,
  price,
  fullyUpgraded,
  tickClock,
} from '../dist/engine.js';
import { MARKET } from '../dist/navigation.js';
import { unlockScene, prestige } from '../dist/engine.js';
test('manual collection is timed, limited to one plant and pays only at the market', () => {
  const s = freshState(),
    f = ensureField(s);
  f[0].quality = 0;
  assert.deepEqual(advanceDig(s, f, [0, 1], 1.2), []);
  assert.equal(f[0].work, 0.5);
  assert.equal(f[1].work, 0);
  assert.deepEqual(advanceDig(s, f, [0, 1], 1.2), [0]);
  assert.equal(consumePlant(s, f[0]), 6);
  assert.equal(s.coins, 0);
  assert.equal(s.earned, 0);
  assert.equal(bagCount(s), 1);
  s.player = { x: 20, z: 20 };
  assert.equal(sell(s, MARKET), 0);
  Object.assign(s.player, MARKET);
  assert.equal(sell(s, MARKET), 6);
  assert.equal(s.coins, 6);
  assert.equal(s.earned, 6);
  assert.equal(bagCount(s), 0);
});
test('a full bag neither consumes plants nor traps completed work after selling', () => {
  const s = freshState(),
    f = ensureField(s);
  for (let i = 0; i < capacity(s); i++) consumePlant(s, { type: 0, quality: 0, growth: 1, work: 1 });
  const p = f[23];
  p.work = 1;
  const before = structuredClone(p);
  assert.equal(consumePlant(s, p), 0);
  assert.deepEqual(p, before);
  assert.deepEqual(advanceDig(s, f, [23], 2), []);
  Object.assign(s.player, MARKET);
  sell(s, MARKET);
  assert.deepEqual(advanceDig(s, f, [23], 0.1), [23]);
  assert.ok(consumePlant(s, p));
  assert.equal(p.growth, 0);
});
test('quality prices are locked at harvest and soil improves two rare tiers', () => {
  const s = freshState();
  consumePlant(s, { type: 0, quality: 2, growth: 1, work: 1 });
  assert.equal(bagValue(s), 15);
  s.scene = 4;
  assert.equal(bagValue(s), 15);
  let initial = qualityOdds(s);
  s.levels.soil = 5;
  const improved = qualityOdds(s);
  assert.ok(improved.gold > initial.gold && improved.silver > initial.silver);
  const counts = [0, 0, 0];
  for (let i = 0; i < 10000; i++) counts[rollQuality(s)]++;
  assert.ok(counts.every((n) => n > 0));
  assert.ok(Math.abs(counts[2] / 10000 - improved.gold) < 0.025);
});
test('quality rolls once on maturity, then survives save and reload', () => {
  const s = freshState(),
    f = ensureField(s);
  f[0].growth = 0.999;
  f[0].rolled = false;
  regrow(s, 1);
  const q = f[0].quality,
    r = s.rng;
  regrow(s, 1);
  assert.equal(s.rng, r);
  const loaded = restore(JSON.stringify(s));
  assert.equal(loaded.fields[0][0].quality, q);
});
test('old 56-plant saves extend without losing money, tools or partial work', () => {
  const s = freshState();
  s.version = 2;
  s.coins = 321;
  s.ownedTools = [0, 1];
  s.tool = 1;
  s.fields[0] = Array.from({ length: 56 }, (_, id) => ({ id, type: 0, growth: 0.5, work: 0.4 }));
  const n = restore(JSON.stringify(s));
  assert.equal(n.coins, 321);
  assert.equal(n.tool, 1);
  assert.equal(ensureField(n).length, PLANT_COUNT);
  assert.equal(n.fields[0][0].work, 0.4);
  assert.equal(n.fields[0][0].growth, 0.5);
});
test('tools unlock in order, capacity is enforced and upgrades have finite caps', () => {
  const s = freshState();
  s.coins = 1e7;
  assert.equal(buyTool(s, 2), false);
  assert.equal(buyTool(s, 1), true);
  assert.equal(TOOLS[s.tool].count, 2);
  for (const key in UPGRADES) {
    for (let n = 0; n < 20; n++) buy(s, key);
    assert.equal(s.levels[key], UPGRADES[key].max);
    assert.equal(price(s, key), Infinity);
  }
  assert.ok(capacity(s) > 128);
  assert.equal(CROPS.length, 12);
});
test('offline workers respect bag capacity and never grant coins directly', () => {
  const s = freshState();
  ensureField(s);
  s.levels.helper = 4;
  s.savedAt = 1000;
  const n = offline(s, 7201000);
  assert.equal(n, capacity(s));
  assert.equal(s.coins, 0);
  assert.equal(bagCount(s), capacity(s));
  assert.equal(offline(s, 99999999), 0);
});
test('normal completion requires every upgrade; debug cannot record completion', () => {
  const s = freshState();
  assert.equal(fullyUpgraded(s), false);
  s.ownedTools = TOOLS.map((_, i) => i);
  s.ownedScenes = [0, 1, 2, 3, 4];
  for (const k in UPGRADES) s.levels[k] = UPGRADES[k].max;
  s.debug = true;
  tickClock(s, 60);
  assert.equal(s.completedAt, null);
  s.debug = false;
  tickClock(s, 1);
  assert.equal(s.completedAt, 61);
});
test('scene purchases charge once and preserve independent regrowth and bag prices', () => {
  const s = freshState();
  s.coins = 5000;
  const a = ensureField(s);
  a[0].growth = 0.2;
  consumePlant(s, { type: 0, quality: 0, growth: 1, work: 1 });
  assert.ok(unlockScene(s, 1));
  const coins = s.coins;
  ensureField(s);
  assert.ok(unlockScene(s, 0));
  assert.ok(unlockScene(s, 1));
  assert.equal(s.coins, coins);
  assert.equal(s.fields[0][0].growth, 0.2);
  assert.equal(bagValue(s), 6);
});
test('a new season keeps discoveries and maps but resets money, gear and inventory', () => {
  const s = freshState();
  assert.equal(prestige(s), null);
  s.earned = 72000;
  s.ownedScenes = [0, 1, 2];
  s.found = [0, 5];
  s.coins = 999;
  s.ownedTools = [0, 1];
  consumePlant(s, { type: 0, quality: 2, growth: 1, work: 1 });
  const n = prestige(s);
  assert.equal(n.spring, 2);
  assert.equal(n.season, 2);
  assert.equal(n.coins, 0);
  assert.equal(bagCount(n), 0);
  assert.deepEqual(n.ownedTools, [0]);
  assert.deepEqual(n.ownedScenes, [0, 1, 2]);
  assert.deepEqual(n.found, [0, 5]);
});
test('malformed saves recover and numeric ownership bounds are validated', () => {
  assert.equal(restore('broken').coins, 0);
  const s = restore(
    JSON.stringify({
      version: 2,
      coins: -50,
      tool: 99,
      ownedTools: [99],
      scene: 99,
      ownedScenes: [99],
      levels: { soil: 200 },
    }),
  );
  assert.equal(s.coins, 0);
  assert.equal(s.tool, 0);
  assert.equal(s.scene, 0);
  assert.equal(s.levels.soil, 5);
  assert.deepEqual(s.ownedScenes, [0]);
});
