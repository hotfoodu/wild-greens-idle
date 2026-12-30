import test from 'node:test';
import assert from 'node:assert/strict';
import { followCamera } from '../dist/camera-follow.js';
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`);
test('following thousands of turns preserves the player-centred camera angle and zoom', () => {
  const eye = { x: 12, y: 21, z: 31 },
    target = { x: -2, y: 0.85, z: 7 },
    offset = { x: 14, y: 20.15, z: 24 };
  for (let i = 0; i < 12000; i++) {
    const p = { x: Math.sin(i * 0.031) * 23, z: Math.cos(i * 0.017) * 18, y: (i % 99) / 300 };
    followCamera(eye, target, p);
    close(target.x, p.x);
    close(target.z, p.z);
    for (const axis of ['x', 'y', 'z']) close(eye[axis] - target[axis], offset[axis]);
  }
});
test('reset uses the current saved or teleported player rather than an old spawn point', () => {
  const eye = {},
    target = {};
  const player = { x: 22, z: -17, y: 0.31 };
  followCamera(eye, target, player, true);
  close(target.x, 22);
  close(target.z, -17);
  close(target.y, 1.16);
  close(eye.x - target.x, 13);
  close(eye.z - target.z, 23);
  followCamera(eye, target, { x: -19, z: 21 }, true, true);
  close(target.x, -19);
  close(target.z, 21);
  close(eye.z - target.z, 25.3);
});
test('a manually rotated and zoomed orbit is retained after movement or returning from observation', () => {
  const target = { x: 4, y: 0.85, z: 3 },
    eye = { x: -6, y: 7, z: 1 };
  followCamera(eye, target, { x: -15, z: 19 });
  close(eye.x - target.x, -10);
  close(eye.y - target.y, 6.15);
  close(eye.z - target.z, -2);
});
