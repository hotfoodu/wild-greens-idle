import { WILDLIFE } from './wildlife.js';
import { walkable } from './navigation.js';
import { PLANT_COUNT, TOOLS } from './engine.js';
// Overlapping thickets keep empty walking lanes while spreading across the meadow.
export function fieldLayout(scene = 0, season = 1, count = PLANT_COUNT) {
  let seed = (83071 + scene * 7919 + season * 104729) >>> 0;
  const r = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const centers = [
    [-6, 9],
    [-1, 10],
    [-10, 4],
    [-4, 3],
    [2, 4],
    [-16, 10],
    [-18, 2],
    [-21, -5],
    [-14, -5],
    [-7, -3],
    [1, -3],
    [17, 5],
    [20, 12],
    [12, 17],
    [3, 19],
    [-17, 18],
  ].map(([x, z]) => ({ x: x + (r() - 0.5) * 1.6, z: z + (r() - 0.5) * 1.5 }));
  if (scene === 1) centers[13] = { x: 17.3 + (r() - 0.5), z: 18.2 + (r() - 0.5) };
  const out = [];
  for (let i = 0; i < count; i++) {
    let best = null,
      gap = -1;
    const cluster = i % centers.length,
      c = centers[cluster];
    for (let n = 0; n < 1600; n++) {
      const a = r() * Math.PI * 2,
        rad = Math.sqrt(r()) * (n > 900 ? 4.5 : 3.3),
        p = {
          id: i,
          x: c.x + Math.cos(a) * rad,
          z: c.z + Math.sin(a) * rad * 0.82,
          cluster,
          yaw: r() * Math.PI * 2,
          scale: 0.86 + r() * 0.3,
        };
      if (
        !walkable(scene, p.x, p.z, 1.05) ||
        Math.hypot(p.x - WILDLIFE[scene].x, p.z - WILDLIFE[scene].z) < 1.31 ||
        (scene === 4 && p.x > -1.5 && p.x < 7 && Math.abs(p.z - 1.74) < 1.28)
      )
        continue;
      const d = Math.min(...out.map((q) => Math.hypot(q.x - p.x, q.z - p.z)), 99);
      if (d > gap) {
        gap = d;
        best = p;
      }
      if (d >= 1.05) {
        best = p;
        break;
      }
    }
    if (!best) throw new Error('No accessible plant location');
    out.push(best);
  }
  return out;
}
export const TOOL_RADII = [0.95, 2.4, 3, 3.8, 4.7, 5.6, 6.7];
// Tools favor different shapes. A hoe follows the direction of the target,
// a sickle sweeps a wide arc, a mower cuts in a lane, a tractor in a swath.
export const TECHNIQUES = [
  '单株 · 精准拔取',
  '近邻 · 连根挖起',
  '直列 · 沿线松土',
  '扇面 · 顺势挥割',
  '环形 · 左右双收',
  '窄带 · 沿途推割',
  '宽幅 · 整片收割',
];
export function targetBatch(plants, positions, anchorId, tool, player = null) {
  const a = positions[anchorId],
    spec = TOOLS[tool];
  if (!a || !spec || !(plants[anchorId]?.growth >= 1)) return [];
  const px = player?.x ?? a.x,
    pz = player?.z ?? a.z,
    dist = Math.hypot(a.x - px, a.z - pz);
  if (dist > spec.reach) return [];
  const yaw = dist > 0.1 ? Math.atan2(a.x - px, a.z - pz) : (player?.yaw ?? 0);
  const dx = Math.sin(yaw),
    dz = Math.cos(yaw),
    radius = TOOL_RADII[tool],
    set = [];
  for (const p of plants) {
    if (p.growth < 1) continue;
    const pos = positions[p.id],
      x = pos.x - a.x,
      z = pos.z - a.z,
      d = Math.hypot(x, z);
    if (d > radius || Math.hypot(pos.x - px, pos.z - pz) > spec.reach) continue;
    const along = x * dx + z * dz + dist,
      cross = Math.abs(x * dz - z * dx);
    if (
      (tool === 2 && cross > 1.38) ||
      (tool === 3 && along < -0.45) ||
      (tool === 5 && (along < -0.9 || cross > 2.5)) ||
      (tool === 6 && along < -1.4)
    )
      continue;
    set.push([p.id, d + (tool === 2 || tool === 5 ? cross * 0.45 : 0)]);
  }
  return set
    .sort((a, b) => a[1] - b[1])
    .slice(0, spec.count)
    .map((e) => e[0]);
}
