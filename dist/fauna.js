import * as T from 'three';
import { Maker, groupAt, blob, glow, tuft, pebble } from './craft.js';
import { WILDLIFE } from './wildlife.js';
const rice = '#fffae2',
  ink = '#3d2c25',
  feet = '#ee8b2c',
  plume = '#667477';
const egg = '#ffd351',
  flame = '#d96024',
  pink = '#fb9a83';
const sides = [-1, 1];

function eyes(b, x, y, z, r) {
  for (const side of sides) {
    b.ball('#301e19', side * x, y, z, r, r * 1.15, r * 0.81);
    b.ball('#fffceb', side * x - 0.012, y + 0.013, z + r * 0.72, r * 0.37);
  }
}
function fowl(root, x, z, y, duck, chick, phase, scale) {
  const g = groupAt(root, x, y, z),
    body = groupAt(g, 0, duck ? 0.163 : 0.29, 0);
  const head = groupAt(body, 0, duck ? 0.374 : 0.303, duck ? 0.273 : 0.241);
  const color = chick ? egg : duck ? rice : '#cf8e48';
  const b = new Maker(),
    h = new Maker(),
    legs = [];
  g.scale.setScalar(scale);
  b.ball(color, 0, 0.105, 0, 0.319, 0.288, 0.442);
  b.ball(chick ? '#ffe679' : rice, 0, 0.098, 0.191, 0.276, 0.289, 0.278);
  for (const side of sides) {
    b.ball(
      chick ? '#f8af2f' : duck ? '#fff7d4' : '#ae6137',
      side * 0.256,
      0.147,
      -0.071,
      0.104,
      0.172,
      0.282,
      0,
      0,
      0.23,
    );
    for (let k = 0; k < 3; k++)
      b.ball(
        chick ? '#ffcf29' : duck ? '#efdfc5' : plume,
        0.319 * side,
        0.11 + k * 0.062,
        -0.223,
        0.042,
        0.045,
        0.133,
        0,
        0,
        0.25,
      );
  }
  for (let j = -1; j <= 1; j++)
    b.ball(chick ? egg : duck ? rice : ink, j * 0.117, 0.214, -0.326, 0.11, 0.12, 0.246, 0.13 * j, 0, 0.54);
  b.mesh(body);
  h.ball(color, 0, 0.127, 0, 0.236, 0.246, 0.227);
  if (!duck && !chick) {
    for (let j = -1; j <= 1; j++) h.ball('#e74b35', 0, 0.379 - 0.032 * j * j, 0.098 * j, 0.065, 0.134, 0.069);
    h.ball('#e8502a', 0, 0.002, 0.19, 0.055, 0.098, 0.04);
  }
  eyes(h, 0.127, 0.159, 0.181, 0.033);
  h.ball(feet, 0, 0.077, 0.215, duck ? 0.132 : 0.074, duck ? 0.036 : 0.055, 0.128);
  h.ball('#bf6322', 0, 0.044, 0.22, duck ? 0.104 : 0.055, 0.018, 0.102);
  h.mesh(head);
  if (!duck) {
    for (const side of sides) {
      const leg = groupAt(g, side * 0.094, 0.269, 0),
        l = new Maker();
      l.post(feet, 0, -0.101, 0, 0.024, 0.245);
      for (let j = -1; j <= 1; j++) l.rod(feet, [0, -0.215, 0], [j * 0.057, -0.235, 0.111], 0.018);
      l.mesh(leg);
      legs.push(leg);
    }
    blob(g, 0, 0, 1.167, 0.97, 0.41);
  } else {
    const a = new Maker();
    a.ring('#adeede', 0, 0, 0, 0.539, 0.013);
    const rim = a.mesh(g, glow, false);
    rim.scale.set(0.761, 1, 1.163);
  }
  return (t) => {
    const p = t * 0.43 + phase;
    g.position.x = x + Math.sin(p) * (duck ? 0.576 : 0.47);
    g.position.z = z + Math.cos(p) * (duck ? 1.57 : 0.271);
    if (duck) {
      g.position.y = y + Math.cos(t * 2.22 + phase) * 0.018;
      g.rotation.y = Math.atan2(0.576 * Math.cos(p), -1.57 * Math.sin(p));
    } else {
      g.rotation.y = 0.9 * Math.cos(p) + 0.23;
      legs.forEach((leg, i) => (leg.rotation.x = Math.sin(t * 7.1 + phase + i * Math.PI) * 0.34));
      body.position.y = 0.29 + 0.018 * Math.abs(Math.cos(t * 7.1 + phase));
    }
    const peck = Math.max(0, Math.cos(t * 1.88 + phase)) ** 7;
    head.rotation.y = 0.35 * Math.sin(t * 1.23 + phase);
    body.rotation.x = (duck ? 0.24 : 0.96) * peck;
  };
}
function mammal(root, x, z, fox) {
  const g = groupAt(root, x, 0, z),
    body = groupAt(g, 0, 0.389, 0),
    head = groupAt(body, 0, 0.338, 0.282),
    tail = groupAt(body, 0, 0.02, -0.313);
  const fur = fox ? flame : rice,
    shadow = fox ? '#87381b' : '#dfc6b8';
  const b = new Maker(),
    h = new Maker(),
    w = new Maker();
  b.ball(fur, 0, 0.039, 0, 0.341, fox ? 0.338 : 0.411, 0.398);
  b.ball(rice, 0, 0.105, 0.282, 0.26, 0.286, 0.129);
  for (const side of sides) {
    b.ball(fur, 0.251 * side, -0.11, -0.109, 0.184, 0.251, 0.239);
    b.ball(shadow, 0.251 * side, -0.3, 0.037, 0.165, 0.094, 0.232);
    b.ball(fur, 0.151 * side, -0.129, 0.274, 0.092, 0.223, 0.104);
    b.ball(fox ? ink : rice, 0.151 * side, -0.304, 0.319, 0.107, 0.085, 0.141);
    h.ball(
      fur,
      side * 0.165,
      fox ? 0.219 : 0.381,
      0.012,
      fox ? 0.131 : 0.115,
      fox ? 0.219 : 0.38,
      0.082,
      0,
      -side * 0.256,
    );
    h.ball(
      pink,
      side * 0.17,
      fox ? 0.243 : 0.431,
      0.062,
      0.078,
      fox ? 0.134 : 0.246,
      0.052,
      0,
      -side * 0.256,
    );
    if (fox) h.add(pebble, ink, side * 0.224, 0.373, 0.016, 0.088, 0.135, 0.061, 0, 0, -side * 0.284);
  }
  b.mesh(body);
  h.ball(fur, 0, 0.016, 0.056, 0.345, 0.285, 0.313);
  for (const side of sides) {
    h.ball(rice, side * 0.112, -0.078, 0.291, fox ? 0.184 : 0.125, 0.097, 0.103, 0, 0.21 * side);
    h.ball(pink, side * 0.208, -0.037, 0.301, 0.048, 0.029, 0.024);
  }
  eyes(h, 0.147, 0.042, 0.338, 0.039);
  h.ball(fox ? ink : '#b05b4d', 0, -0.043, 0.396, 0.048, 0.034, 0.029);
  h.mesh(head);
  if (fox) {
    w.ball(flame, 0.126, 0.118, -0.25, 0.209, 0.202, 0.367, -0.365, 0, 0.276);
    w.ball(rice, 0.307, 0.265, -0.601, 0.182, 0.176, 0.266, -0.477, 0, 0.427);
  } else w.ball('#fffefb', 0, 0.041, -0.117, 0.138);
  w.mesh(tail);
  blob(g, 0, 0, 1.57, 1.186, 0.49);
  g.rotation.y = fox ? 0.574 : 1.017;
  return (t) => {
    const jump = fox ? 0 : Math.max(0, Math.cos(t * 1.51)) ** 8;
    g.position.y = jump * 0.196;
    body.rotation.x = 0.043 * Math.sin(t * 1.88);
    tail.rotation.y = fox ? 0.35 + 0.401 * Math.sin(t * 1.87) : 0.37 * Math.sin(t * 4);
    head.rotation.y = Math.sin(t * 0.83) * 0.53;
    head.rotation.z = Math.sin(t * 1.74) * 0.103;
    head.rotation.x = Math.sin(t * 0.754) * 0.113 - 0.071;
  };
}
function owl(root, x, z) {
  const b = new Maker(),
    g = groupAt(root, x, 0, z, -0.476);
  b.post('#7f5036', 0, 0.553, 0, 0.41, 1.106, 0.8);
  b.post('#d39052', 0, 1.101, 0, 0.331, 0.035, 1.03);
  for (let j = 0; j < 5; j++) {
    const a = j * 1.256;
    b.rod(
      '#6d4021',
      [Math.sin(a) * 0.277, 0.848, Math.cos(a) * 0.277],
      [Math.sin(a) * 0.672, 0.012, Math.cos(a) * 0.672],
      0.12,
      0.7,
    );
    b.add(tuft, '#89ab49', Math.sin(a) * 0.372, 1.05, Math.cos(a) * 0.353, 0.131, 0.062, 0.168);
  }
  b.ball('#8a6847', 0, 1.442, 0, 0.339, 0.414, 0.281);
  b.ball('#fff0b6', 0, 1.43, 0.131, 0.263, 0.284, 0.171);
  for (const d of sides) {
    b.ball('#684529', d * 0.297, 1.42, -0.056, 0.115, 0.294, 0.188, 0, 0.27 * d);
    b.ball(feet, d * 0.127, 1.17, 0.127, 0.063, 0.055, 0.107);
    for (let j = 0; j < 3; j++)
      b.add(
        pebble,
        '#b48a5b',
        d * (0.052 + j * 0.062),
        1.368 + 0.134 * (j % 2),
        0.282 - j * 0.012,
        0.044,
        0.049,
        0.028,
      );
  }
  b.mesh(g);
  const head = groupAt(g, 0, 1.81, 0),
    h = new Maker();
  h.ball('#835238', 0, 0, 0, 0.384, 0.324, 0.329);
  for (const d of sides) {
    h.add(tuft, '#4f362d', d * 0.278, 0.201, 0.023, 0.109, 0.221, 0.13, 0, 0, -0.504 * d);
    h.ball(rice, d * 0.157, 0.017, 0.204, 0.222, 0.217, 0.147, 0, 0.206 * d);
    h.ball('#ffd266', d * 0.166, 0.038, 0.325, 0.126, 0.124, 0.071);
  }
  h.add(pebble, feet, 0, -0.09, 0.367, 0.073, 0.122, 0.061, 0.29);
  h.mesh(head);
  const iris = new Maker();
  eyes(iris, 0.159, 0.038, 0.372, 0.077);
  const m = iris.mesh(head, glow, false);
  const glowLight = new T.PointLight('#ffce83', 2.6, 4.175, 2);
  glowLight.position.set(0, 2.5, 1.694);
  g.add(glowLight);
  blob(g, 0, 0, 2, 1.547, 0.5);
  return (t) => {
    head.rotation.y = Math.sin(t * 0.93) * 0.813;
    head.rotation.z = 0.18 * Math.cos(0.57 * t);
    m.scale.y = Math.cos(t * 1.96) > 0.991 ? 0.114 : 1;
  };
}

export function wildlife(root, id, animated) {
  const { x, z } = WILDLIFE[id];
  let y = 0;
  if (id === 0) {
    animated.push(
      fowl(root, x, z, 0, false, false, 0.75, 1),
      fowl(root, x - 0.688, z + 0.238, 0, false, true, 1.01, 0.525),
      fowl(root, x - 1.236, z - 0.283, 0, false, true, 1.42, 0.47),
    );
    y = 0.541;
  } else if (id === 1) {
    animated.push(
      fowl(root, x, z, 0.055, true, false, 2.143, 1.26),
      fowl(root, x + 0.211, z - 0.48, 0.055, true, true, 2.997, 0.772),
    );
    y = 0.498;
  } else if (id === 4) {
    animated.push(owl(root, x, z));
    y = 1.742;
  } else {
    animated.push(mammal(root, x, z, id === 3));
    y = 0.66;
  }
  return new T.Vector3(x, y, z);
}
