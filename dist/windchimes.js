import { Maker, groupAt, pebble, tuft, daisy, glow } from './craft.js';
import { TRAILS } from './trails.js';
export function pendant(b, id, x = 0, y = 0, z = 0, k = 1) {
  const color = TRAILS[id].tint;
  const dot = (c, dx, dy, r, h = r, angle = 0) =>
    b.add(tuft, c, x + dx * k, y + dy * k, z, k * r, k * h, k * r * 0.53, 0, 0, angle);
  const link = (c, px, py, qx, qy, w) =>
    b.rod(c, [x + px * k, y + py * k, z], [x + qx * k, y + qy * k, z], w * k);
  if (id === 0) {
    dot(color, 0, 0, 0.081, 0.139, -0.632);
    link('#ffe98c', -0.069, -0.116, 0.065, 0.089, 0.01);
    for (let i = -1; i <= 1; i++)
      link('#ffe98c', 0.03 * i, 0.05 * i, 0.057 + 0.031 * i, 0.024 + 0.05 * i, 0.007);
  } else if (id === 1) {
    for (const d of [-1, 1]) {
      b.ring(color, x + 0.046 * k * d, y + 0.007 * k, z, 0.052 * k, 0.019 * k, 0, 0, d * 0.564, 12);
      link(color, 0.014 * d, -0.036, 0.068 * d, -0.14, 0.021);
    }
    dot('#fff5bd', 0, 0, 0.035);
  } else if (id === 2) {
    for (const d of [-1, 1]) {
      b.tri(
        [x, y, z],
        [x + k * 0.153 * d, y + 0.116 * k, z],
        [x + k * 0.053 * d, y - 0.043 * k, z - 0.037 * k],
        color,
        '#d2eb69',
        color,
      );
      link('#7ba534', 0, -0.045, 0.052 * d, -0.115, 0.017);
    }
    dot('#b6db41', 0, 0, 0.044, 0.084);
  } else if (id === 3) {
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2,
        dx = Math.sin(a) * k * 0.132,
        dy = Math.cos(a) * k * 0.132;
      b.tri(
        [x, y, z],
        [x + dx, y + dy, z],
        [x + dx * 0.31 - dy * 0.66, y + dy * 0.31 + dx * 0.66, z + 0.044 * k],
        i % 2 ? color : '#fc6744',
      );
    }
    dot('#fff6ad', 0, 0, 0.035);
  } else {
    dot('#ffdb6e', 0, 0.018, 0.095, 0.117);
    for (const d of [-1, 1]) b.post(color, x, y + 0.111 * k * d, z, 0.066 * k, 0.038 * k, 1, 8);
    link('#fe8e35', 0, -0.131, 0, -0.204, 0.022);
  }
  b.ring('#ffcf65', x, y + 0.114 * k, z, 0.046 * k, 0.011 * k, 0);
}
export function windchime(root, id) {
  const q = TRAILS[id],
    parent = groupAt(root, q.x + 0.642, 0, q.z - 0.179),
    m = new Maker();
  const wood = '#965630';
  m.post(wood, 0, 1.17, 0, 0.05, 2.46, 0.685);
  m.rod(wood, [-0.784, 2.383, 0], [0.191, 2.483, 0], 0.04);
  m.rod(wood, [0, 2.041, 0], [-0.33, 2.45, 0], 0.029);
  for (let i = 0; i < 4; i++) m.post('#ffc564', 0, 2.189 + i * 0.092, 0, 0.058, 0.031);
  m.add(tuft, '#ba9874', 0, 0.036, 0, 0.249, 0.139, 0.265);
  daisy(m, -0.12, 0.165, 0.17, 0.115);
  m.mesh(parent);
  const g = groupAt(parent, -0.59, 2.377, 0),
    w = new Maker(),
    c = q.tint;
  w.post(wood, 0, -0.113, 0, 0.018, 0.231);
  w.post(c, 0, -0.356, 0, 0.229, 0.221, 0.651, 14);
  w.ring('#ffd367', 0, -0.461, 0, 0.235, 0.026);
  w.rod('#fff0b2', [0, -0.423, 0], [0, -0.82, 0], 0.013);
  w.ball('#e7852f', 0, -0.513, 0, 0.075);
  w.soft('#fff2c8', 0, -0.902, 0, 0.341, 0.455, 0.052);
  pendant(w, id, 0, -0.896, 0.063, 0.89);
  w.mesh(g, glow, false);
  return (t, a, available) => {
    parent.visible = available && !a?.open;
    g.rotation.z = Math.sin(t * 2) * 0.139;
    g.rotation.y = Math.cos(t * 0.874) * 0.53;
  };
}
