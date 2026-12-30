import test from 'node:test';
import assert from 'node:assert/strict';
import { fieldLayout, targetBatch } from '../dist/field-layout.js';
import { MARKET, SPAWN, walkable, findPath, followPath } from '../dist/navigation.js';
import { freshState, TOOLS } from '../dist/engine.js';
test('expanded clusters are stable and every plant is reachable from the market', () => {
  for (let scene = 0; scene < 5; scene++) {
    const points = fieldLayout(scene);
    assert.equal(points.length, 128);
    assert.deepEqual(points, fieldLayout(scene));
    assert.ok(Math.max(...points.map((p) => p.x)) - Math.min(...points.map((p) => p.x)) > 40);
    for (const p of points) {
      assert.ok(walkable(scene, p.x, p.z));
      assert.ok(findPath(scene, MARKET, p).length, `${scene}:${p.id}`);
      const nearest = Math.min(...points.filter((q) => q !== p).map((q) => Math.hypot(q.x - p.x, q.z - p.z)));
      assert.ok(nearest > 1.04);
      assert.ok(nearest < 5.5);
    }
  }
});
test('harvest batches respect player distance as well as tool radius and maturity', () => {
  const positions = fieldLayout(),
    plants = positions.map((p) => ({ id: p.id, growth: 1, work: 0 }));
  const a = positions[0];
  assert.deepEqual(targetBatch(plants, positions, 0, 0, { x: 25, z: 24 }), []);
  assert.deepEqual(targetBatch(plants, positions, 0, 0, a), [0]);
  for (let t = 0; t < TOOLS.length; t++)
    for (const id of targetBatch(plants, positions, 0, t, a))
      assert.ok(Math.hypot(positions[id].x - a.x, positions[id].z - a.z) <= TOOLS[t].reach);
});
test('navigation walks around water and reaches the selling radius', () => {
  const s = freshState();
  s.scene = 1;
  s.player = { x: 19, z: 10 };
  const route = findPath(1, s.player, MARKET);
  assert.ok(route.length);
  for (let i = 0; i < 3000 && route.length; i++) {
    followPath(s, route, 0.1);
    assert.ok(walkable(1, s.player.x, s.player.z));
  }
  assert.ok(Math.hypot(s.player.x - MARKET.x, s.player.z - MARKET.z) < 0.3);
  assert.ok(walkable(0, SPAWN.x, SPAWN.z));
});
test('ten seasons keep an irregular but connected cluster layout on every map', () => {
  for (let scene = 0; scene < 5; scene++)
    for (let season = 1; season <= 10; season++) {
      const p = fieldLayout(scene, season);
      for (const a of p) {
        assert.ok(walkable(scene, a.x, a.z));
        const gap = Math.min(...p.filter((b) => a !== b).map((b) => Math.hypot(a.x - b.x, a.z - b.z)));
        assert.ok(gap > 1.04 && gap < 5.8, `${scene}/${season}/${a.id}: ${gap}`);
      }
    }
});
