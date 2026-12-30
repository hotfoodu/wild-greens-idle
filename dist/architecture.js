import { Maker, groupAt, blob, matte, glow, TAU, pebble, tuft, daisy } from './craft.js';
import { vendor } from './actors.js';
import { cropObject } from './botany.js';
import { MARKET } from './navigation.js';
const wood = '#a45b2b',
  oak = '#d38a42',
  bark = '#6e4126',
  tile = '#396166',
  plaster = '#fff0cc';
export function cottage(b, x, z, s = 1, roof = tile) {
  const box = (color, dx, y, dz, w, h, d, ry = 0, rz = 0, rx = 0) =>
    b.box(color, x + dx * s, y * s, z + dz * s, w * s, h * s, d * s, ry, rz, rx);
  box(plaster, 0, 1.73, 0, 5.52, 3.4, 4.18);
  for (let row = 0; row < 3; row++)
    for (let j = 0; j < 9; j++)
      box(
        ['#ada282', '#898d7c', '#bbae93'][(j + row) % 3],
        -2.51 + j * 0.618 + (row % 2) * 0.095,
        0.123 + row * 0.195,
        2.119,
        0.605,
        0.18,
        0.17,
      );
  for (const dir of [-1, 1]) {
    box(wood, dir * 2.73, 1.991, 2.161, 0.159, 2.884, 0.185);
    box(wood, dir * 2.73, 1.991, -2.161, 0.159, 2.884, 0.185);
    box('#976038', dir * 2.78, 0.492, 0, 0.125, 0.45, 4.25);
    for (let j = 0; j < 4; j++) box('#845132', dir * 2.774, 1.931, -1.83 + j * 1.218, 0.135, 3.04, 0.122);
    const end = z + dir * 2.16 * s;
    b.tri([x - 2.85 * s, 3.31 * s, end], [x + 2.85 * s, 3.31 * s, end], [x, 4.908 * s, end], plaster);
    box(wood, 0, 3.38, dir * 2.221, 5.69, 0.217, 0.185);
    box(bark, 0, 4.09, dir * 2.231, 0.159, 1.442, 0.164);
    for (const e of [-1, 1]) box(wood, e * 1.373, 4.094, dir * 2.316, 3.5, 0.176, 0.151, 0, -e * 0.524);
  }
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const a = (j + 0.503) / 7,
        h = 5.174 - 2.07 * a + 0.394 * a ** 3,
        w = a * 3.38;
      box(j % 2 ? roof : '#315156', sign * w, h, 0, 0.598, 0.138, 5.345, 0, -sign * (0.535 - 0.213 * a * a));
      for (let col = 0; col < 20; col++)
        box(
          (j + col) % 3 ? '#4d7670' : '#628378',
          sign * w,
          h + 0.098,
          col * 0.273 - 2.59,
          0.599,
          0.073,
          0.082,
          0,
          -sign * (0.535 - 0.213 * a * a),
        );
    }
    for (const dz of [-2.69, 2.69]) {
      box('#724329', sign * 1.457, 4.251, dz, 3.396, 0.187, 0.121, 0, -sign * 0.513);
      box('#663f30', sign * 3.057, 3.473, dz, 0.778, 0.198, 0.141, 0, -sign * 0.155);
    }
    box(bark, sign * 3.252, 3.339, 0, 0.179, 0.171, 5.374);
    for (let j = 0; j < 11; j++)
      box(wood, sign * 3.002, 3.282, -2.452 + j * 0.49, 0.585, 0.129, 0.14, 0, -sign * 0.357);
  }
  box('#608982', 0, 5.17, 0, 0.22, 0.219, 5.7);
  for (const side of [-1, 1]) box('#417371', 0, 5.264, side * 2.758, 0.242, 0.281, 0.46, 0, 0, -0.24 * side);
  box(bark, 1.208, 1.752, 2.185, 1.441, 2.504, 0.163);
  for (let j = 0; j < 6; j++)
    box(j % 2 ? '#bd7036' : '#c47c44', 0.667 + j * 0.219, 1.704, 2.286, 0.205, 2.286, 0.128);
  for (const y of [0.882, 2.5]) box('#79472c', 1.205, y, 2.365, 1.358, 0.113, 0.06);
  b.add(tuft, '#ffc249', x + 0.822 * s, 1.674 * s, z + 2.456 * s, 0.065 * s);
  box(wood, 1.205, 3.056, 2.293, 1.726, 0.174, 0.406);
  for (let j = 0; j < 3; j++)
    box(
      ['#aaa288', '#cbbf9b', '#c4ae89'][j],
      1.205,
      0.073 + j * 0.162,
      2.947 - j * 0.23,
      2.164 - 0.13 * j,
      0.172,
      0.743,
    );
  for (const offset of [-1.784, -0.469]) {
    box(bark, offset, 1.984, 2.175, 1.204, 1.42, 0.189);
    box('#326069', offset, 1.989, 2.285, 1.036, 1.235, 0.075);
    for (const dx of [-0.229, 0.229]) box('#477b7b', offset + dx, 2.267, 2.324, 0.407, 0.465, 0.051);
    for (const dx of [-0.51, 0, 0.51]) box(oak, offset + dx, 1.99, 2.353, 0.069, 1.294, 0.103);
    for (const dy of [-0.599, 0, 0.599]) box(oak, offset, 1.99 + dy, 2.357, 1.115, 0.073, 0.093);
    box(wood, offset, 1.254, 2.364, 1.356, 0.132, 0.442);
    box('#a2592e', offset, 1.344, 2.55, 1.138, 0.316, 0.369);
    for (let j = 0; j < 8; j++) {
      const px = x + (offset - 0.532 + j * 0.145) * s,
        py = (1.574 + Math.sin(j * 4) * 0.058) * s;
      b.add(pebble, '#4f923a', px, py, z + 2.556 * s, 0.16 * s, 0.16 * s, 0.179 * s);
      daisy(b, px, py + 0.119 * s, z + 2.627 * s, 0.087 * s, j % 2 ? '#ff9372' : '#ffdf81');
    }
  }
  box('#b5936c', -1.46, 4.996, -0.97, 0.821, 1.696, 0.79);
  box('#956448', -1.46, 5.825, -0.97, 1, 0.211, 1.02);
}
export function fence(b, x, z, n, a = 0) {
  const dx = Math.cos(a),
    dz = Math.sin(a);
  for (let j = 0; j <= n; j++) {
    const px = x + j * 1.622 * dx,
      pz = z + j * 1.622 * dz;
    b.box(wood, px, 0.545, pz, 0.155, 1.09, 0.155, -a, Math.sin(j) * 0.039);
    b.box('#e3a559', px, 1.095, pz, 0.215, 0.083, 0.215, -a);
    for (const y of [0.364, 0.801]) {
      if (j < n)
        b.box('#be7740', px + 0.812 * dx, y, pz + 0.812 * dz, 1.722, 0.12, 0.082, -a, 0.015 * Math.cos(j));
      b.add(pebble, '#5a4a39', px - 0.09 * dz, y, pz + 0.09 * dx, 0.027);
    }
  }
}
export function lantern(b, lit, x, y, z, size = 1, color = '#f55a2c') {
  b.rod(bark, [x, y + 0.46 * size, z], [x, y + 0.72 * size, z], 0.014);
  lit.add(tuft, color, x, y, z, 0.294 * size, 0.357 * size, 0.291 * size);
  for (const sign of [-1, 1]) b.post('#e4a131', x, y + sign * 0.302 * size, z, 0.186 * size, 0.089 * size);
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    for (const side of [-1, 1])
      b.rod(
        '#fdad42',
        [x + Math.sin(a) * size * 0.171, y + side * 0.293 * size, z + Math.cos(a) * size * 0.171],
        [x + Math.sin(a) * size * 0.29, y, z + Math.cos(a) * size * 0.29],
        0.011 * size,
      );
  }
  b.post('#f19025', x, y - 0.489 * size, z, 0.044 * size, 0.246 * size);
}
export function table(b, x, z, width = 2) {
  b.box(oak, x, 0.801, z, width, 0.137, 0.968);
  for (const dx of [-1, 1])
    for (const dz of [-1, 1]) b.box(wood, x + dx * width * 0.387, 0.416, z + dz * 0.34, 0.144, 0.82, 0.132);
  for (let i = 0; i < Math.ceil(width); i++) {
    const px = x - width * 0.393 + i * 0.794;
    b.post('#f9edc2', px, 0.936, z, 0.171, 0.137, 1.36);
    b.post(i % 2 ? '#6ab134' : '#ddb334', px, 1.013, z, 0.192, 0.038);
  }
}
export function market(root, id, animated) {
  const hut = groupAt(root, MARKET.x, 0, MARKET.z - 1.79),
    b = new Maker(),
    lit = new Maker();
  const colors = ['#289178', '#4196ad', '#368358', '#d17635', '#605595'];
  for (const side of [-1, 1])
    for (const d of [-1, 1]) {
      b.post(wood, side * 1.706, 1.28, d * 0.714, 0.087, 2.573, 0.906);
      b.post('#e6aa51', side * 1.706, 0.529, d * 0.714, 0.146, 1.083);
      b.ring('#ffdc84', side * 1.706, 0.896, d * 0.714, 0.149, 0.021);
    }
  for (let j = 0; j < 11; j++) {
    const x = (j - 5) * 0.367,
      c = j % 2 ? '#fff2c6' : colors[id];
    b.box(c, x, 2.788, -0.468, 0.371, 0.095, 1.256, 0, 0, -0.32);
    b.box(c, x, 2.797, 0.424, 0.371, 0.095, 0.984, 0, 0, 0.416);
    b.box(c, x, 2.574, 0.983, 0.371, 0.077, 0.457, 0, 0, 0.072);
    b.box(c, x, 2.496, 1.173, 0.369, 0.209, 0.071);
    b.add(tuft, c, x, 2.406, 1.177, 0.188, 0.149, 0.041);
  }
  b.rod(oak, [-2.185, 3.003, -0.022], [2.185, 3.003, -0.022], 0.084);
  b.rod('#dbac68', [-2.046, 2.431, -1], [2.046, 2.431, -1], 0.09);
  b.box(oak, 0, 0.926, 0.58, 3.718, 0.147, 0.731);
  for (let j = 0; j < 12; j++)
    b.box(j % 2 ? '#a56232' : '#b9713d', -1.661 + j * 0.302, 0.446, 0.779, 0.298, 0.829, 0.136);
  b.box('#6f3b21', 0, 0.203, 0.859, 3.689, 0.162, 0.087);
  b.box(colors[id], 0, 0.651, 0.875, 1.18, 0.642, 0.044);
  for (const sign of [-1, 1])
    b.rod('#ffebae', [0.002, 0.432, 0.91], [sign * 0.268, 0.767, 0.91], 0.079, 0.12);
  for (const x of [-1.1, 1.03]) {
    b.post('#a25d23', x, 1.166, 0.556, 0.285, 0.325, 1.38);
    for (let j = 0; j < 3; j++) b.ring('#edba67', x, 1.096 + j * 0.092, 0.556, 0.324 + j * 0.028, 0.026);
    const greens = cropObject(x < 0 ? 2 : 3);
    greens.position.set(x, 1.246, 0.555);
    greens.scale.setScalar(0.548);
    hut.add(greens);
  }
  for (const x of [-1.684, 1.684]) lantern(b, lit, x, 1.911, 0.914, 0.613);
  b.mesh(hut);
  lit.mesh(hut, glow, false);
  blob(hut, 0, 0, 6, 3.79, 0.45);
  const person = vendor(hut, id);
  person.name = 'marketHost';
  person.position.z = 0.075;
  animated.push((t) => {
    person.rotation.y = 0.26 * Math.sin(t * 0.836);
    person.position.y = Math.sin(t * 2.22) * 0.016 + 0.081;
  });
  const sign = new Maker();
  sign.post(wood, 2.611, 0.766, 0.232, 0.076, 1.562);
  sign.box('#80532e', 2.675, 1.284, 0.225, 1.121, 0.523, 0.116, 0, 0.12);
  sign.box('#d19349', 2.675, 1.295, 0.294, 0.985, 0.423, 0.034, 0, 0.12);
  sign.add(pebble, '#e3f789', 2.604, 1.334, 0.325, 0.172, 0.104, 0.042, 0, 0.39);
  sign.rod('#fff3b3', [2.373, 1.204, 0.353], [2.848, 1.402, 0.353], 0.024);
  for (let j = 0; j < 9; j++)
    daisy(
      sign,
      2.176 + Math.sin(j * 2.1) * 0.373,
      0.273 + 0.121 * Math.sin(j),
      0.255 + Math.cos(j * 3) * 0.314,
      0.116,
    );
  sign.mesh(hut);
  return hut;
}
export function pavilion(b, x, z) {
  b.box('#b7bb96', x, 0.177, z, 4.01, 0.354, 3.28);
  for (const a of [-1, 1])
    for (const h of [-1, 1]) b.post('#914726', x + a * 1.56, 1.676, z + h * 1.328, 0.117, 2.728);
  for (let k = 0; k < 12; k++) {
    const v = k / 12;
    b.box(k % 2 ? '#44665c' : '#507865', x, 2.992 + v * 0.893, z, 4.8 - 3.92 * v, 0.129, 4.19 - 3.55 * v);
  }
  b.post('#bc843f', x, 4.034, z, 0.143, 0.472, 0.4);
  for (let k = -1; k <= 1; k++) b.box(wood, x + k * 0.91, 0.65, z - 1.115, 0.915, 0.146, 0.472);
}
