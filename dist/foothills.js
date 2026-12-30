// Curved rice terraces and bamboo thickets built on the same coordinate system as the meadow.
import { Maker, matte, pebble, tuft, TAU } from './craft.js';
import { cottage } from './architecture.js';

function terraceZ(row, x) {
  const stagger = Math.min(1, row * 0.41);
  return (
    -6.88 -
    row * 3.54 +
    stagger *
      (Math.sin(x * 0.189 + row * 0.33) * 1.84 +
        Math.cos(x * 0.31 - row * 0.254) * 0.95 +
        Math.cos(x * 0.088 + 0.713) * 1.46) +
    0.155 * Math.cos(0.45 * x)
  );
}
const laneX = (i) => 7.68 + 1.39 * Math.cos(0.96 * i);
const elevation = (i) => 0.426 + i * 0.596;
// A single strip of paddy between low walls, each sorted quad shares an edge.
export function terraces(root, b, r, animated) {
  const rice = new Maker(),
    reflection = new Maker(),
    bank = new Maker();
  const colors = ['#ac862e', '#d68c30', '#deaa2a', '#b6a943', '#f3bc3a', '#8f9d4f'];
  for (let i = 0; i < 9; i++) {
    const y = elevation(i),
      row = laneX(i);
    for (let j = -50; j < 50; j++) {
      const x = j * 0.62,
        x2 = x + 0.62,
        z = terraceZ(i, x),
        z2 = terraceZ(i, x2);
      const rear = terraceZ(i + 1, x),
        rear2 = terraceZ(i + 1, x2),
        grass = colors[(i + Math.floor((x + 32) / 11)) % colors.length];
      const wet =
        (Math.cos(0.47 * i - 0.032 * x) < -0.3 && i <= 5) ||
        (x < row - 1.22 && x > -6 && i === 1) ||
        (i === 3 && x > 9);
      const span = (obj, z0, z1, dy, t0, t1, dy2, base, tip = base) =>
        obj.quad([x, y + dy, z0], [x2, y + dy, z1], [x2, y + dy2, t1], [x, y + dy2, t0], base, tip);
      span(bank, z + 0.03, z2 + 0.03, -0.64, z - 0.31, z2 - 0.31, 0.014, '#80522f', '#bd7f41');
      span(bank, z - 0.31, z2 - 0.31, 0.016, z - 0.51, z2 - 0.51, 0.117, '#ba9726', '#ffe48a');
      span(bank, z - 0.51, z2 - 0.51, 0.119, z - 0.73, z2 - 0.73, 0.106, '#f6c756');
      span(bank, z - 0.73, z2 - 0.73, 0.106, z - 0.81, z2 - 0.81, 0, '#ac7338');
      span(
        wet ? reflection : bank,
        z - 0.8,
        z2 - 0.8,
        0,
        rear - 0.33,
        rear2 - 0.33,
        0,
        wet ? '#f6b579' : grass,
        wet ? '#9b7c87' : '#97923f',
      );
      if (j % 4 !== 0 && i < 4 && Math.abs(x - row) > 1.21) {
        const size = r(0.19, 0.48);
        bank.add(
          pebble,
          ['#a96847', '#df9d63', '#98613b'][Math.abs((i + j) % 3)],
          x,
          y - 0.313,
          z - 0.128,
          size * 1.225,
          0.66 * size,
          0.69 * size,
          0,
          r(0, TAU),
        );
      }
      if (Math.abs(x - row) < 1.32) continue;
      const count = wet ? 3 : i > 5 ? 5 : 12;
      for (let k = 0; k < count; k++) {
        const px = x + r(0, 0.62),
          pz = r(terraceZ(i + 1, px) + 0.19, terraceZ(i, px) - 0.93);
        if (wet) {
          reflection.add(pebble, '#ffdfa0', px, y + 0.024, pz, r(0.093, 0.393), 0.011, 0.047);
        } else {
          const h = 0.28 + 0.095 * Math.sin(x * 2.33 + i) + r(-0.058, 0.148);
          for (let side = -1; side <= 1; side++) {
            const dx = side * r(0.14, 0.211);
            rice.tri(
              [px - 0.051, y, pz - 0.058],
              [px + 0.05, y, pz + 0.061],
              [px + dx + 0.1, y + h * (side ? 1 : 1.24), pz + side * 0.13],
              '#928533',
              grass,
              side ? '#ffe065' : '#fff0a6',
            );
          }
          if (k % 4 === 0)
            rice.add(pebble, '#ffcb45', px + 0.116, y + h * 1.149, pz, 0.042, 0.126, 0.04, 0, 0.68, -0.41);
        }
      }
    }
    const x = laneX(i),
      x2 = laneX(i + 1);
    for (let k = 0; k < 5; k++) {
      const v = k / 5,
        px = x + (x2 - x) * v,
        z = terraceZ(i, px),
        rear = terraceZ(i + 1, px);
      bank.box(
        k % 2 ? '#eec088' : '#db9e5d',
        px,
        y - 0.081 + v * 0.596,
        z + (rear - z) * v + 0.328,
        2.33,
        0.438,
        1.152,
        Math.atan2(x - x2, z - rear),
      );
      if (i < 5 && k === 0) {
        for (const d of [-1, 1]) {
          const edge = px + 1.13 * d;
          b.post('#995027', edge, y + 0.48, z + 0.23, 0.055, 1.24);
          b.rod(
            '#e9b260',
            [edge, y + 0.98, z + 0.23],
            [x2 + d * 1.13, y + 1.576, terraceZ(i + 1, x2) + 0.23],
            0.044,
          );
        }
      }
    }
    if (i === 3 || i === 5 || i === 7) {
      const wall = i === 3 ? 16 : i === 5 ? -19 : 3,
        base = new Maker(),
        s = i === 7 ? 0.79 : 0.65;
      cottage(base, wall, terraceZ(i, wall) - 1.61, s, '#744f47');
      base.mesh(root, matte).position.y = y - 0.02;
    }
    for (let k = 0; k < 5; k++) {
      const x = k % 2 ? -27 + r(0, 6) : 16 + r(0, 12),
        z = terraceZ(i, x) - 0.71;
      if (Math.abs(x - 16) < 2.5 && i === 3) continue;
      const height = r(1.35, 4.42);
      b.post('#613219', x, y + height * 0.236, z, 0.108, height * 0.51);
      for (let a = 0; a < 3; a++)
        b.add(
          tuft,
          ['#615e28', '#858539', '#b7a733'][a],
          x + 0.13 * Math.sin(a * 2.4),
          y + height * (0.574 + 0.144 * a),
          z,
          0.845 - a * 0.166,
          height * 0.37,
          0.867 - a * 0.173,
        );
    }
  }
  bank.mesh(root, matte);
  reflection.mesh(root, matte, false);
  rice.mesh(root, matte, false);
  const x = -11,
    z = -14.9,
    ground = 1.13;
  b.post('#dec5a2', x, ground + 0.55, z, 2.273, 1.37, 0.966, 14);
  b.post('#fae1b0', x, ground + 3.68, z, 2.194, 5.67, 0.572, 14);
  for (let i = 0; i < 14; i++) {
    const a = (i * TAU) / 14;
    b.box(
      i % 3 ? '#c68c51' : '#aa7745',
      x + Math.sin(a) * 2.16,
      ground + 1.28,
      z + Math.cos(a) * 2.16,
      0.986,
      0.511,
      0.18,
      a,
    );
    b.rod(
      '#b47740',
      [x + Math.sin(a) * 2.072, ground + 1.55, z + Math.cos(a) * 2.072],
      [x + Math.sin(a) * 1.303, ground + 6.5, z + Math.cos(a) * 1.303],
      0.061,
    );
  }
  for (const [h, radius] of [
    [1.54, 2.14],
    [4.21, 1.74],
    [6.38, 1.46],
  ])
    b.post('#935533', x, ground + h, z, radius, 0.154, 1, 14);
  b.post('#b04632', x, ground + 7.39, z, 1.68, 2.08, 0.058, 14);
  b.post('#814628', x, ground + 6.46, z, 1.765, 0.218, 0.965, 14);
  b.add(tuft, '#e0a642', x, ground + 8.451, z, 0.196);
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    b.box('#73442d', x + Math.sin(a) * 1.89, ground + 3.15, z + Math.cos(a) * 1.89, 0.734, 1.236, 0.13, a);
    b.box('#ffbe63', x + Math.sin(a) * 1.966, ground + 3.15, z + Math.cos(a) * 1.966, 0.54, 1.04, 0.098, a);
    b.box('#814528', x + Math.sin(a) * 2.015, ground + 3.15, z + Math.cos(a) * 2.015, 0.57, 0.08, 0.069, a);
  }
  b.box('#68351e', x, ground + 1.844, z + 2.163, 1.11, 1.832, 0.202);
  const sails = new Maker();
  for (let j = 0; j < 4; j++) {
    const a = (j * Math.PI) / 2,
      c = Math.cos(a),
      s = Math.sin(a);
    sails.rod('#62361d', [0, 0, 0], [c * 3.947, s * 3.947, 0], 0.084);
    for (let i = 0; i < 10; i++) {
      const d = 1.05 + i * 0.293,
        w = 0.411 + d * 0.173;
      sails.box(
        i === 8 || i === 1 ? '#e56034' : '#fff0ca',
        c * d - s * w * 0.47,
        s * d + c * w * 0.47,
        0.056,
        0.279,
        w,
        0.087,
        0,
        a,
      );
      sails.box('#a96932', c * d - s * w, s * d + c * w, 0.042, 0.31, 0.074, 0.093, 0, a);
    }
  }
  sails.post('#e8ab4e', 0, 0, 0, 0.286, 0.65);
  sails.ball('#84431e', 0, 0, 0.156, 0.367, 0.366, 0.373);
  const m = sails.mesh(root);
  m.position.set(x, ground + 5.37, z + 2.46);
  animated.push((t) => (m.rotation.z = t * 0.337 + 0.312));
}

export function bambooGrove(root, r, animated) {
  const posts = new Maker(),
    leaves = new Maker(),
    bases = [];
  // Keep the two pavilions, the centre of the field and their approaches clear.
  for (let i = 0; i < 63; i++) {
    const a = i * 2.3999,
      x = i < 39 ? Math.sin(a) * 27.5 : r(-27, 26),
      z = i < 39 ? Math.cos(a) * 23.85 : r(-23, -15.6);
    if ((x < -14 && z < -8.2 && z > -18) || (x > 8 && x < 16 && z < -8 && z > -18.7)) continue;
    bases.push([x, z, r(5, 11.8)]);
  }
  bases.push(
    [-21, -9.48, 8],
    [-13.8, -10.37, 6],
    [6.1, -8.4, 9.65],
    [9.65, -9.56, 8.81],
    [8.66, -1.5, 7.45],
    [10.941, 3.53, 7.93],
    [9.95, 6.78, 6.86],
    [-19.3, 13.97, 8],
  );
  for (const [x, z, h] of bases) {
    for (let stem = 0; stem < 3; stem++) {
      const px = x + stem * 0.53,
        pz = z + r(-0.38, 0.38),
        height = h * r(0.66, 1.14),
        slope = (stem - 1) * 0.072 + r(-0.047, 0.061);
      const radius = height * 0.006 + 0.068;
      for (let k = 0; k < 8; k++) {
        const y = (k * height) / 8,
          s = px + slope * y,
          t = y + height / 8;
        posts.rod(
          ['#317651', '#5b9854', '#387f58'][stem],
          [s, y, pz],
          [px + t * slope, t, pz],
          radius,
          0.932,
        );
        posts.post('#aac863', s, y + 0.016, pz, radius * 1.151, 0.048);
        posts.post('#2e6141', s, y + 0.052, pz, radius * 1.03, 0.033);
        if (k < 3 || (k === 4 && stem !== 1)) continue;
        const angle = r(0, TAU),
          dx = Math.sin(angle),
          dz = Math.cos(angle);
        const len = (k < 6 ? 1.311 : 0.968) * r(0.78, 1.29);
        const by = y + len * 0.472,
          bx = s + dx * len,
          bz = pz + dz * len;
        posts.rod('#447d47', [s, y, pz], [bx, by, bz], 0.025, 0.247, 5);
        for (let j = 0; j < 10; j++) {
          const v = 0.3 + 0.07 * j,
            theta = angle + (j % 2 === 0 ? 1 : -1) * (1.29 - v * 0.87);
          const a = [s + dx * len * v, y + 0.476 * len * v, pz + dz * len * v],
            w = r(0.057, 0.119),
            size = r(0.449, 0.89);
          const ex = Math.sin(theta),
            ez = Math.cos(theta),
            fall = 0.58 - v * 0.97 + r(-0.253, 0.175);
          const corner = (sign) => [
            a[0] + ex * size * 0.386 + sign * ez * w,
            a[1] + fall * 0.34 + 0.051 + sign * w * 0.43,
            a[2] + ez * size * 0.384 - sign * ex * w,
          ];
          const tip = [a[0] + ex * size, a[1] + fall, a[2] + ez * size];
          const color = ['#47944c', '#70ac4f', '#91be49', '#296e41'][j % 4];
          leaves.tri(a, corner(1), tip, '#31683d', color, '#bae677');
          leaves.tri(a, tip, corner(-1), '#357640', color, color);
        }
      }
    }
  }
  const leafy = matte.clone(),
    breeze = { value: 0 };
  leafy.onBeforeCompile = (s) => {
    s.uniforms.breeze = breeze;
    s.vertexShader =
      'uniform float breeze;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
   transformed.x+=sin(position.x*.663+position.z*.6+breeze*1.82)*.062;
   transformed.y+=sin(position.x*1.26+position.z*.9+breeze*2.11)*.056;`,
      );
  };
  animated.push((t) => (breeze.value = t));
  posts.mesh(root, matte);
  leaves.mesh(root, leafy, false);
}
