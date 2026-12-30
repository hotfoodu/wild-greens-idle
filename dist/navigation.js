import { walkFactor } from './festival.js';
export const MARKET = { x: -5, z: 16 };
export const SPAWN = { x: 0.67, z: 10.53, yaw: -0.5 };
export const BOUNDS = { minX: -27, maxX: 25, minZ: -19, maxZ: 24 };
const buildings = [
  [
    [-16, -16, 2.85, 2.27],
    [16.4, -16, 3.45, 2.65],
    [-8.72, 14.14, 1.04, 0.64],
    [-0.09, 14.21, 1.09, 0.89],
    [-5.06, 18.53, 2.89, 0.69],
  ],
  [
    [15.43, -14.28, 3.16, 2.65],
    [-11.18, -16, 2.24, 1.86],
    [11.48, -13.09, 0.5, 1.62],
  ],
  [[6, -6, 0.65, 0.67]],
  [],
  [[-12.7, -13, 1.78, 1.43]],
];
export function walkable(scene, x, z, margin = 0.4) {
  if (
    x < BOUNDS.minX + margin ||
    x > BOUNDS.maxX - margin ||
    z < BOUNDS.minZ + margin ||
    z > BOUNDS.maxZ - margin
  )
    return false;
  if (
    buildings[scene]?.some(([cx, cz, w, h]) => Math.abs(x - cx) < w + margin && Math.abs(z - cz) < h + margin)
  )
    return false;
  if (scene === 0 && x > 2.4 - margin && x < 9.3 + margin && z > -10.4 - margin && z < -4.2 + margin)
    return false;
  if (
    scene === 0 &&
    x > -10.9 &&
    x < 2.1 &&
    Math.abs(z + 3.12) < 0.12 + margin &&
    !(x > -3.6 + margin && x < -1.6 - margin)
  )
    return false;
  if (scene === 0 && Math.abs(x + 10.7) < 0.12 + margin && z > -3.2 && z < 0.2) return false;
  if (scene === 0 && Math.hypot(x - 11, z + 1) < 0.95 + margin) return false;
  const trunks =
    [
      [
        [-11.3, -3.2],
        [-13.2, 4.5],
        [11.7, -6],
        [15.5, -11],
      ],
      [
        [-13, 1],
        [17, -4],
      ],
      [],
      [
        [-14, 2],
        [15, -1],
      ],
      [
        [-15, 1],
        [17, 6],
      ],
    ][scene] || [];
  if (trunks.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 0.27 + margin)) return false;
  if (scene === 1) {
    const center = 9.8 + Math.sin(z * 0.13) * 2.1;
    if (Math.abs(x - center) < 2.55 + margin && Math.abs(z + 7) > 0.65 - margin * 0.2) return false;
  }
  if (scene === 3 && z < -6.8) return false;
  if (scene === 4 && ((x - 10) / (6.5 + margin)) ** 2 + ((z + 8) / (10.5 + margin)) ** 2 < 1) return false;
  return !(
    Math.abs(x - MARKET.x) < 2.1 + margin &&
    z > MARKET.z - 3.1 - margin &&
    z < MARKET.z - 0.5 + margin
  );
}
export function surfaceHeight(scene, x, z) {
  if (scene === 1 && Math.abs(z + 7) < 0.86 && Math.abs(x - (9.8 + Math.sin(-7 * 0.13) * 2.1)) < 3.35)
    return 0.31;
  if (
    scene === 2 &&
    ((Math.abs(x + 18) < 2 && Math.abs(z + 14) < 1.65) || (Math.abs(x - 12) < 2 && Math.abs(z + 15) < 1.65))
  )
    return 0.35;
  if (scene === 4 && x > -1.28 && x < 6.74 && Math.abs(z - 1.76) < 0.91) return 0.303;
  return 0;
}
export const walkSpeed = (s) => (s.tool === 6 ? 5.1 : 4.5) * walkFactor(s);
export function movePlayer(s, dx, dz, dt) {
  const n = Math.hypot(dx, dz);
  if (n < 0.001 || dt <= 0) return 0;
  const speed = walkSpeed(s),
    step = (speed * dt) / n,
    p = s.player,
    ox = p.x,
    oz = p.z;
  const steps = Math.ceil((speed * dt) / 0.18);
  for (let i = 0; i < steps; i++) {
    const x = (dx * step) / steps,
      z = (dz * step) / steps;
    if (walkable(s.scene, p.x + x, p.z + z)) {
      p.x += x;
      p.z += z;
    } else {
      if (walkable(s.scene, p.x + x, p.z)) p.x += x;
      if (walkable(s.scene, p.x, p.z + z)) p.z += z;
    }
  }
  p.yaw = Math.atan2(dx, dz);
  return Math.hypot(p.x - ox, p.z - oz);
}
export function segmentClear(scene, a, b) {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.15));
  for (let i = 0; i <= n; i++)
    if (!walkable(scene, a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false;
  return true;
}
function gridAnchor(scene, p) {
  const options = [];
  for (let x = Math.round(p.x) - 2; x <= Math.round(p.x) + 2; x++)
    for (let z = Math.round(p.z) - 2; z <= Math.round(p.z) + 2; z++) options.push({ x, z });
  options.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
  return options.find((q) => segmentClear(scene, p, q));
}
export function findPath(scene, from, to) {
  if (!walkable(scene, to.x, to.z)) return [];
  if (segmentClear(scene, from, to)) return [{ x: to.x, z: to.z }];
  const start = gridAnchor(scene, from),
    goal = gridAnchor(scene, to);
  if (!start || !goal) return [];
  const key = (p) => p.x + ',' + p.z,
    open = [{ ...start, g: 0, f: 0 }],
    seen = new Map([[key(start), 0]]),
    parents = new Map();
  let end;
  for (let n = 0; n < 6000 && open.length; n++) {
    open.sort((a, b) => a.f - b.f);
    const p = open.shift();
    if (key(p) === key(goal)) {
      end = p;
      break;
    }
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      const q = { x: p.x + dx, z: p.z + dz };
      if (!walkable(scene, q.x, q.z) || !segmentClear(scene, p, q)) continue;
      const k = key(q),
        g = p.g + Math.hypot(dx, dz);
      if (g >= (seen.get(k) ?? Infinity)) continue;
      seen.set(k, g);
      parents.set(k, p);
      open.push({ ...q, g, f: g + Math.hypot(q.x - goal.x, q.z - goal.z) });
    }
  }
  if (!end) return [];
  const path = [{ x: to.x, z: to.z }];
  while (key(end) !== key(start)) {
    path.unshift({ x: end.x, z: end.z });
    end = parents.get(key(end));
    if (!end) return [];
  }
  path.unshift(start);
  return path;
}
export function followPath(s, path, dt) {
  let moved = 0;
  for (let budget = dt; budget > 1e-6 && path.length; ) {
    const q = path[0],
      d = Math.hypot(q.x - s.player.x, q.z - s.player.z);
    if (d < 0.035) {
      s.player.x = q.x;
      s.player.z = q.z;
      path.shift();
      continue;
    }
    const slice = Math.min(budget, d / walkSpeed(s));
    const step = movePlayer(s, q.x - s.player.x, q.z - s.player.z, slice);
    moved += step;
    budget -= slice;
    if (step < 1e-8 && slice > 1e-6) {
      path.length = 0;
      break;
    }
  }
  return moved;
}
