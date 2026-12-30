import * as T from 'three';
import { Maker, groupAt, TAU, tuft, pebble, cylinder, daisy, blob } from './craft.js';
const steel = '#8ca7a9',
  edge = '#e9f3dc',
  shadow = '#425e5c',
  oak = '#cc7936',
  brass = '#ffb745',
  brown = '#783c26',
  teal = '#10866b',
  fern = '#3da956',
  cream = '#ffefbc',
  red = '#ed633b',
  rubber = '#283737',
  skin = '#f7ba8a';
const tools = new Map(),
  helpers = new Map();
const stroke = (b, x, y, z, dx, dy, dz, r, c = steel) =>
  b.rod(c, [x, y, z], [x + dx, y + dy, z + dz], r, 1, 10);
function hands(b) {
  for (const d of [-1, 1]) {
    b.ball(skin, d * 0.197, 0.084, -0.019, 0.166, 0.077, 0.197);
    b.ball('#ef996d', d * 0.072, 0.088, 0.039, 0.063, 0.059, 0.139, d * -0.469);
    b.ball(cream, d * 0.2, 0.083, -0.17, 0.153, 0.084, 0.071);
    for (let j = 0; j < 4; j++) {
      const h = [0.139, 0.172, 0.156, 0.112][j];
      b.ball(skin, d * (0.103 + j * 0.067), 0.082, 0.127 + h * 0.41, 0.037, 0.048, h);
      b.ball('#ffdec5', d * (0.103 + j * 0.067), 0.112, 0.127 + h * 1.18, 0.026, 0.013, 0.031);
    }
  }
}
function crescent(b, x, y, k, dir) {
  const pt = (t, offset) => [
    x + dir * k * (t * 0.962),
    y + k * (0.38 * Math.sin(t * Math.PI * 0.802) + 0.069 * t + offset * (1 - t ** 1.86)),
    0.018,
  ];
  for (let i = 0; i < 21; i++) {
    const u = i / 21,
      v = (i + 1) / 21;
    for (const [a, c, color] of [
      [-0.068, -0.035, edge],
      [-0.035, 0.089, steel],
      [0.089, 0.132, shadow],
    ])
      b.quad(pt(u, a), pt(v, a), pt(v, c), pt(u, c), color);
    stroke(
      b,
      pt(u, 0.131)[0],
      pt(u, 0.131)[1],
      0.018,
      pt(v, 0.131)[0] - pt(u, 0.131)[0],
      pt(v, 0.131)[1] - pt(u, 0.131)[1],
      0,
      0.012 * (1 - u) + 0.005,
      shadow,
    );
  }
}
function handTool(b, id) {
  const h = [0, 1.193, 1.47, 1.346, 1.858][id];
  b.post(oak, 0, (h + 0.16) * 0.5, 0, 0.044, h - 0.16, 1.18);
  b.post(shadow, 0, 0.279, 0, 0.067, 0.275);
  for (const y of [0.23, 0.376, h - 0.038]) b.post(brass, 0, y, 0, 0.073, 0.029);
  for (let j = 0; j < 9; j++) b.post(j % 2 ? brown : '#ab5b29', 0, 0.719 + j * 0.033, 0, 0.062, 0.039);
  for (let j = -1; j < 2; j++) b.ball(brass, 0, 0.818 + j * 0.09, 0.062, 0.011);
  if (id === 1) {
    for (const d of [-1, 1]) stroke(b, 0, h, 0, d * 0.145, 0.14, 0, 0.029, shadow);
    stroke(b, -0.142, h + 0.142, 0, 0.284, 0, 0, 0.046, brown);
    const v = (x, y) => [
      x * (0.192 + 0.042 * y),
      0.05 + 0.36 * y + 0.135 * Math.abs(x) ** 2,
      0.071 * x * x + 0.031 * y,
    ];
    for (let j = 0; j < 12; j++) {
      const l = j / 6 - 1,
        r = (j + 1) / 6 - 1;
      b.quad(v(l, 0), v(r, 0), v(r, 0.124), v(l, 0.124), edge);
      b.quad(v(l, 0.124), v(r, 0.124), v(r, 0.9), v(l, 0.9), steel, shadow);
    }
    b.post('#6c878b', 0, 0.306, 0.064, 0.043, 0.19, 0.85, 8);
    b.ball(brass, 0, 0.32, 0.105, 0.018);
  } else if (id === 2) {
    stroke(b, -0.237, 0.137, 0, 0.474, 0, 0, 0.07, shadow);
    for (let j = 0; j < 9; j++) {
      const x = j / 9 - 0.5,
        v = (x, t) => [x * (0.371 + t * 0.229), 0.17 - 0.142 * t + 0.072 * x * x, t * 0.497];
      b.quad(v(x, 0), v(x, 0.91), v(x + 0.112, 0.91), v(x + 0.112, 0), steel);
      b.quad(v(x, 0.91), v(x, 1), v(x + 0.112, 1), v(x + 0.112, 0.91), edge);
    }
    for (const d of [-1, 1]) stroke(b, d * 0.126, 0.138, 0, 0, -0.07, -0.218, 0.026, steel);
  } else {
    crescent(b, 0, 0.114, id === 4 ? 1.239 : 0.908, 1);
    b.post(brown, 0, h - 0.069, 0, 0.068, 0.178);
    if (id === 4) {
      crescent(b, 0, 1.232, 0.809, -1);
      b.post(shadow, 0, 1.258, 0, 0.071, 0.158);
      b.post(brass, 0, 1.332, 0, 0.076, 0.034);
    }
    b.rod(teal, [0, h, 0], [-0.169, h - 0.06, -0.079], 0.053, 0.5);
    b.rod(fern, [0, h, 0], [-0.091, h - 0.223, -0.045], 0.045, 0.31);
  }
}
function wheel(group, px, r, z, dir) {
  const b = new Maker(),
    w = groupAt(group, px, r, z);
  w.name = 'wheel';
  const width = r * 0.654;
  const hub = (color, x, radius, depth) =>
    b.add(cylinder(1, 1, 18), color, x, 0, 0, radius, depth, radius, 0, 0, Math.PI / 2);
  hub(rubber, 0, r * 0.94, width);
  hub('#52625a', dir * width * 0.48, r * 0.73, width * 0.16);
  hub(brass, dir * width * 0.57, r * 0.536, width * 0.2);
  hub('#fff6bd', dir * width * 0.72, r * 0.255, width * 0.21);
  for (let i = 0; i < 15; i++) {
    const a = (i * TAU) / 15;
    b.box(
      '#354845',
      0,
      Math.cos(a) * r * 0.947,
      Math.sin(a) * r * 0.947,
      width * 1.067,
      0.05,
      r * 0.232,
      0,
      0.008,
      a,
    );
    if (!(i % 3))
      b.add(
        pebble,
        '#7d4d2a',
        dir * width * 0.71,
        Math.cos(a) * r * 0.381,
        Math.sin(a) * r * 0.381,
        r * 0.066,
      );
  }
  b.mesh(w);
}
function engine(group, b, ride) {
  const body = ride ? teal : fern,
    length = ride ? 1.876 : 1.113,
    z = ride ? 0.28 : 0.052,
    front = z + length / 2;
  b.soft(shadow, 0, 0.339, z, 1.16, 0.303, length);
  b.soft(body, 0, 0.515, z, 1.238, 0.173, length + 0.025);
  b.soft(brass, 0, 0.421, front, 1.17, 0.066, 0.052);
  for (const d of [-1, 1])
    for (const p of [-1, 1])
      wheel(
        group,
        d * (ride ? 0.639 : 0.577),
        ride ? (p === 1 ? 0.278 : 0.352) : 0.216,
        z + length * 0.343 * p,
        d,
      );
  const hood = ride ? 0.866 : 0.109;
  b.soft(body, 0, 0.734, hood, 0.911, 0.384, ride ? 0.783 : 0.81);
  b.soft(ride ? '#2fa986' : '#94c75a', 0, 0.944, hood, 0.85, 0.089, 0.724);
  b.soft(rubber, 0, 0.728, hood + 0.395, 0.571, 0.287, 0.038);
  for (let i = -3; i < 4; i++) b.soft(steel, i * 0.073, 0.729, hood + 0.419, 0.024, 0.209, 0.015);
  for (const d of [-1, 1]) {
    b.ball(shadow, d * 0.373, 0.806, hood + 0.394, 0.094, 0.091, 0.062);
    b.ball('#fff69d', d * 0.373, 0.806, hood + 0.428, 0.068, 0.067, 0.047);
    b.soft(brass, d * 0.463, 0.806, hood, 0.04, 0.052, 0.698);
    b.soft(cream, d * 0.471, 0.712, hood, 0.023, 0.087, 0.244);
    b.soft('#b9492c', d * 0.463, 0.418, z - length * 0.468, 0.192, 0.109, 0.134);
  }
  b.post('#ffe9a4', -0.127, 1.006, hood - 0.231, 0.076, 0.038);
  if (!ride) {
    for (const d of [-1, 1]) {
      stroke(b, d * 0.387, 0.54, -0.409, 0, 0.491, -0.537, 0.038, steel);
      b.ball(rubber, d * 0.387, 0.535, -0.393, 0.074);
      b.ball('#fff1b2', d * 0.419, 0.535, -0.393, 0.041);
    }
    stroke(b, -0.465, 1.035, -0.94, 0.93, 0, 0, 0.047, rubber);
    for (let j = -4; j <= 4; j++) b.box(steel, j * 0.121, 0.177, 0.686, 0.072, 0.056, 0.356);
  } else {
    b.soft('#713f28', 0, 0.648, -0.026, 0.682, 0.157, 0.581);
    b.soft('#bc6b36', 0, 0.725, -0.033, 0.624, 0.056, 0.546);
    b.soft('#99512d', 0, 0.867, -0.327, 0.629, 0.41, 0.101);
    b.soft(teal, 0, 0.618, -0.51, 1.086, 0.276, 0.317);
    for (const d of [-1, 1]) {
      b.soft(body, d * 0.612, 0.779, -0.318, 0.337, 0.099, 0.825);
      b.rod('#ecbf6a', [d * 0.478, 0.724, -0.488], [d * 0.478, 2.585, -0.488], 0.039);
      stroke(b, d * 0.481, 2.58, -0.49, 0, 0, 0.955, 0.031, steel);
      b.rod('#344d4e', [d * 0.421, 0.514, 0.195], [d * 0.421, 0.997, 0.427], 0.038);
    }
    b.soft('#086856', 0, 2.62, 0, 1.604, 0.094, 1.455);
    b.soft('#32b181', 0, 2.7, -0.013, 1.572, 0.086, 1.417);
    b.soft('#bee284', 0, 2.751, -0.013, 1.352, 0.03, 1.165);
    for (let j = -2; j < 3; j++) b.soft('#268964', 0.26 * j, 2.763, 0, 0.036, 0.058, 1.112);
    b.post(rubber, -0.517, 2.784, -0.431, 0.103, 0.064);
    b.post('#ff9426', -0.517, 2.867, -0.431, 0.076, 0.123, 0.905);
    b.post('#fff08d', -0.517, 2.919, -0.431, 0.074, 0.015);
    b.rod(shadow, [0, 0.664, 0.558], [0, 1.068, 0.346], 0.043);
    b.ring(rubber, 0, 1.106, 0.339, 0.259, 0.026, 1.05);
    stroke(b, -0.244, 1.11, 0.339, 0.488, 0, 0, 0.018, steel);
    b.post(shadow, 0.42, 1.309, 0.856, 0.048, 0.707);
    b.post(steel, 0.419, 1.584, 0.854, 0.071, 0.16);
    b.rod(shadow, [0.42, 1.651, 0.856], [0.42, 1.711, 0.967], 0.046);
    for (let j = -5; j <= 5; j++) {
      const x = j * 0.178;
      b.box(steel, x, 0.123, 1.593, 0.127, 0.089, 0.726);
      b.tri([x - 0.064, 0.168, 1.924], [x + 0.064, 0.168, 1.924], [x, 0.106, 2.195], edge);
    }
    for (const d of [-1, 1]) b.soft(teal, d * 0.951, 0.287, 1.593, 0.168, 0.461, 0.822);
    const reel = groupAt(group, 0, 0.424, 1.696),
      rot = new Maker();
    reel.name = 'reel';
    stroke(rot, -1, 0.001, 0, 2, 0, 0, 0.067, shadow);
    for (let j = 0; j < 6; j++) {
      const a = (TAU * j) / 6,
        y = 0.239 * Math.sin(a),
        z = 0.239 * Math.cos(a);
      stroke(rot, -0.896, y, z, 1.792, 0, 0, 0.024, brass);
      for (const d of [-1, 1]) stroke(rot, d * 0.837, 0, 0, 0, y, z, 0.031, red);
    }
    rot.mesh(reel);
  }
}
export function equippedTool(id) {
  if (!tools.has(id)) {
    const group = new T.Group(),
      b = new Maker();
    if (!id) hands(b);
    else if (id < 5) handTool(b, id);
    else engine(group, b, id === 6);
    b.mesh(group);
    tools.set(id, group);
  }
  return tools.get(id).clone(true);
}
function woolly(group, b) {
  const wool = '#fff4d6',
    dark = '#524036';
  b.ball(wool, 0, 0.61, -0.06, 0.397, 0.374, 0.542);
  for (let i = 0; i < 25; i++) {
    const z = 0.37 - (i % 5) * 0.204,
      a = (((i / 5) | 0) * TAU) / 5;
    b.add(
      tuft,
      i % 4 ? '#fff6e4' : '#f0e3c4',
      0.278 * Math.cos(a),
      0.601 + 0.259 * Math.sin(a),
      z,
      0.208,
      0.196,
      0.188,
    );
  }
  b.ball('#735544', 0, 0.795, 0.526, 0.247, 0.283, 0.225);
  b.ball('#91634f', 0, 0.683, 0.659, 0.222, 0.154, 0.139);
  b.post('#d56329', 0, 0.574, 0.479, 0.208, 0.083);
  b.ball(brass, 0, 0.486, 0.673, 0.072);
  b.ring(brown, 0, 0.453, 0.679, 0.064, 0.01);
  for (const d of [-1, 1]) {
    b.ball(dark, d * 0.126, 0.823, 0.706, 0.036, 0.05, 0.031);
    b.ball(cream, d * 0.129, 0.848, 0.727, 0.011);
    b.ball('#352823', d * 0.062, 0.672, 0.796, 0.017, 0.011, 0.013);
    b.ball('#795643', d * 0.245, 0.889, 0.536, 0.152, 0.061, 0.079, 0, -d * 0.365);
    b.ball('#d48678', d * 0.263, 0.897, 0.593, 0.094, 0.033, 0.041, 0, -d * 0.365);
    for (const z of [-0.348, 0.245]) {
      const leg = groupAt(group, d * 0.221, 0.427, z),
        foot = new Maker();
      leg.name = d * z > 0 ? 'paw1' : 'paw2';
      foot.post(dark, 0, -0.164, 0, 0.061, 0.312);
      foot.ball(dark, 0, -0.343, 0.024, 0.074, 0.089, 0.08);
      foot.mesh(leg);
    }
  }
  for (let i = -2; i <= 2; i++) b.add(tuft, wool, 0.083 * i, 1.012, 0.556, 0.087, 0.113, 0.133);
  b.ball(wool, 0, 0.644, -0.637, 0.146, 0.182, 0.133);
}
function picker(group, b) {
  const cloth = '#46667c',
    scarf = '#e78550',
    hair = '#5a3c29';
  b.post(cloth, 0, 0.718, 0, 0.353, 0.801, 0.644, 14);
  b.post('#f9d28a', 0, 0.433, 0, 0.371, 0.107, 0.934, 14);
  b.soft('#ffdf98', 0, 0.707, 0.252, 0.405, 0.491, 0.112);
  b.post(teal, 0, 0.827, 0, 0.316, 0.078);
  b.post(scarf, 0, 1.142, 0, 0.257, 0.156, 0.829);
  b.ball(hair, 0, 1.472, -0.08, 0.389, 0.392, 0.362);
  b.ball(skin, 0, 1.431, 0.054, 0.344, 0.328, 0.32);
  for (let i = -3; i < 4; i++)
    b.ball(hair, 0.091 * i, 1.637 - 0.012 * i * i, 0.281 - 0.009 * i * i, 0.117, 0.129, 0.074);
  b.post(oak, 0, 1.754, 0, 0.552, 0.077, 0.81, 22);
  b.post('#f3ba56', 0, 1.861, 0, 0.339, 0.19, 0.799, 18);
  b.post(scarf, 0, 1.836, 0, 0.355, 0.076, 0.934, 18);
  daisy(b, -0.269, 1.868, 0.239, 0.101);
  for (const d of [-1, 1]) {
    b.ball(hair, d * 0.305, 1.35, -0.029, 0.107, 0.192, 0.151);
    b.ball('#302925', d * 0.127, 1.419, 0.36, 0.028, 0.043, 0.021);
    b.ball(cream, d * 0.121, 1.439, 0.373, 0.01);
    b.ball('#e58a65', d * 0.184, 1.35, 0.325, 0.048, 0.023, 0.018);
    const leg = groupAt(group, d * 0.16, 0.423, 0),
      foot = new Maker();
    leg.name = d === 1 ? 'paw1' : 'paw2';
    foot.post(brown, 0, -0.175, 0, 0.102, 0.286);
    foot.ball('#723d28', 0, -0.323, 0.045, 0.107, 0.101, 0.171);
    foot.mesh(leg);
    b.rod(cream, [d * 0.227, 1.033, 0], [d * 0.343, 0.863, 0.129], 0.116);
    b.rod(skin, [d * 0.339, 0.873, 0.132], [d * 0.326, 0.741, 0.326], 0.068);
    b.ball(skin, d * 0.328, 0.739, 0.34, 0.078);
  }
  const spade = equippedTool(1);
  spade.scale.setScalar(0.728);
  spade.position.set(0.344, 0.058, 0.409);
  group.add(spade);
}
function drone(group, b) {
  b.soft(teal, 0, 0.153, 0, 0.651, 0.223, 0.454);
  b.soft('#fff5cb', 0, 0.275, 0, 0.473, 0.111, 0.372);
  b.soft(shadow, 0, 0.113, 0.226, 0.443, 0.156, 0.06);
  for (const d of [-1, 1]) {
    b.ball('#a2ffac', d * 0.097, 0.132, 0.261, 0.021, 0.041, 0.011);
    stroke(b, d * 0.183, 0.068, 0, 0, -0.214, 0, 0.023, shadow);
    stroke(b, d * 0.183, -0.138, -0.213, 0, 0, 0.426, 0.028, shadow);
    for (const z of [-0.432, 0.432]) {
      stroke(b, 0, 0.193, 0, d * 0.481, 0, z, 0.044, steel);
      b.post(d * z > 0 ? red : brass, d * 0.48, 0.216, z, 0.093, 0.134);
      const rotor = groupAt(group, d * 0.48, 0.313, z),
        fan = new Maker();
      rotor.name = 'fan';
      fan.ball(rubber, 0, 0, 0, 0.069, 0.047, 0.069);
      for (const sign of [-1, 1]) fan.add(tuft, '#698680', sign * 0.149, 0, 0, 0.155, 0.018, 0.046, 0, 0.039);
      fan.mesh(rotor);
    }
  }
}
export function helperModel(kind) {
  if (!helpers.has(kind)) {
    const g = new T.Group(),
      b = new Maker();
    if (kind === 'sheep') woolly(g, b);
    else if (kind === 'helper') picker(g, b);
    else drone(g, b);
    b.mesh(g);
    helpers.set(kind, g);
  }
  return helpers.get(kind).clone(true);
}
export function animateHelper(root, walk, t, reduced) {
  for (const joint of root.children) {
    if (joint.name === 'fan') joint.rotation.y = reduced ? 0 : t * 27;
    if (joint.name.startsWith('paw'))
      joint.rotation.x = walk ? (joint.name === 'paw1' ? 0.53 : -0.53) * Math.sin(t * 9) : 0;
  }
}
