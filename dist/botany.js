import * as T from 'three';
import { Maker, TAU, mat, tuft, pebble, cylinder, daisy } from './craft.js';
import { QUALITIES } from './engine.js';

const greens = ['#206842', '#338140', '#62ae40', '#86c645', '#a1d647'],
  jade = ['#1d705f', '#26886a', '#30a76f', '#48c879', '#88dd94'],
  gold = ['#84981d', '#b0bc26', '#e5dc41', '#f4ed52', '#fff598'];
const darken = (color, k) => new T.Color(color).multiplyScalar(k);
const prototypes = new Map();
// Curled leaves with a spine, raised veins, alternating notches and a bright growing tip.
function leaf(b, x, y, z, angle, len, width, rise, c, notch = 0, rows = 9, vein = true, bend = 0.18) {
  const s = Math.sin(angle),
    co = Math.cos(angle),
    base = darken(c, 0.56),
    tip = darken(c, 1.39),
    rib = darken(c, 1.73);
  let prev = null;
  const spine = (t) => [x + s * len * t, y + rise * t + Math.sin(Math.PI * t) * bend, z + co * len * t];
  for (let i = 0; i <= rows; i++) {
    const t = i / rows,
      m = spine(t),
      w = width * (0.025 + Math.sin(Math.PI * t ** 1.26) ** 0.73) * (i % 2 ? 1 - notch : 1);
    const points = [-1, 0, 1].map((side) => [
      m[0] + co * w * side,
      m[1] - (side ? w * 0.29 : 0),
      m[2] - s * w * side,
    ]);
    const hue = darken(c, 0.58 + 0.73 * t);
    if (prev) {
      for (let a = 0; a < 2; a++) {
        const low = a === 1 ? darken(hue, 0.83) : hue;
        b.tri(prev[a], points[a], prev[a + 1], i === 1 ? base : low, low, low);
        b.tri(prev[a + 1], points[a], points[a + 1], low, low, i === rows ? tip : low);
      }
      if (vein && i <= rows - 1) {
        const mid = points[1],
          pm = prev[1],
          vr = 0.011 * (1 - t);
        const t1 = [pm[0] - co * vr, pm[1] + 0.003, pm[2] + s * vr],
          t2 = [pm[0] + co * vr, pm[1] + 0.003, pm[2] - s * vr];
        b.tri(t1, t2, [mid[0], mid[1] + 0.007, mid[2]], rib);
      }
    }
    prev = points;
  }
}
function buildCrop(id) {
  const b = new Maker();
  if ([0, 2, 4, 6].includes(id)) {
    const palette = id === 4 ? gold : greens;
    for (let k = 0; k < 11; k++) {
      const outer = k < 7,
        a = k * 2.399 + id;
      leaf(
        b,
        0,
        0.025,
        0,
        a,
        (outer ? 0.55 : 0.292) + Math.sin(k * 3) * 0.06,
        id === 6 ? 0.19 : outer ? 0.14 : 0.115,
        (outer ? 0.18 : 0.452) + Math.sin(k * 4) * 0.065,
        palette[outer ? 1 + (k % 2) : 2 + (k % 3)],
        id === 6 ? 0 : 0.42,
        id === 6 ? 8 : 12,
      );
    }
    if (id === 0) {
      for (let i = 0; i < 2; i++) {
        const x = (i - 0.5) * 0.209,
          h = 0.51 + i * 0.162;
        b.rod('#91c442', [0, 0.1, 0], [x, h, 0.061], 0.013, 0.6, 5);
        for (let j = 0; j < 3; j++) {
          const dx = (j % 2 ? 1 : -1) * 0.042;
          b.add(pebble, '#dbec71', x + dx, h - 0.055 - j * 0.06, 0.055, 0.051, 0.032, 0.017, 0, 0, dx * 15);
        }
        daisy(b, x, h, 0.061, 0.042);
      }
    }
    if (id === 2)
      for (let j = 0; j < 2; j++) {
        const x = j ? 0.154 : -0.138,
          y = j ? 0.995 : 0.727;
        b.rod('#85ad2f', [0, 0.02, 0], [x, y, 0], 0.018, 0.66, 6);
        for (let i = 0; i < 14; i++) {
          const a = (i * TAU) / 14;
          b.add(
            pebble,
            i % 2 ? '#ffd22e' : '#ffaf08',
            x + Math.sin(a) * 0.127,
            y + 0.017,
            Math.cos(a) * 0.127,
            0.053,
            0.044,
            0.109,
            0,
            a,
          );
        }
        b.add(tuft, '#ff920b', x, y + 0.048, 0, 0.132, 0.073, 0.132);
        daisy(b, x, y + 0.08, 0, 0.084, '#ffe750', '#ffb71e');
      }
    if (id === 4)
      for (let i = 0; i < 5; i++)
        b.add(tuft, '#fffcb9', Math.sin(i * 2) * 0.188, 0.552 + (i % 3) * 0.07, Math.cos(i * 2) * 0.2, 0.046);
    if (id === 6)
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 0.119,
          h = 0.754 + 0.11 * Math.cos(i * 1.8);
        b.rod('#69a833', [0, 0.1, 0], [x, h, 0.04], 0.019, 0.64);
        for (let j = 0; j < 7; j++)
          b.add(pebble, j % 2 ? '#d0bf58' : '#ab9638', x, h - 0.15 + j * 0.026, 0.04, 0.036, 0.044, 0.027);
      }
  } else if (id === 1 || id === 5) {
    for (let j = 0; j < 6; j++) {
      const a = j * 2.4,
        x = Math.sin(a) * 0.345,
        z = Math.cos(a) * 0.345,
        h = 0.229 + (j % 3) * 0.07;
      b.rod(id === 1 ? '#c65942' : '#45813b', [0, 0.02, 0], [x, h, z], 0.018, 0.63);
      if (id === 1)
        for (let k = 0; k < 4; k++) {
          const f = (k + 1) * 0.25;
          b.add(
            tuft,
            ['#5b892e', '#75a83a', '#93bd3e', '#9acd4c'][k],
            x * f,
            h * f + 0.046,
            z * f,
            0.107,
            0.076,
            0.159,
            -0.35,
            a + (k % 2 ? 1 : -1) * 0.76,
          );
        }
      else
        for (let k = 0; k < 3; k++) {
          const theta = a + (k * TAU) / 3;
          for (let sign of [-1, 1])
            b.add(
              pebble,
              k % 2 ? '#288d46' : '#5db842',
              x + Math.sin(theta + sign * 0.329) * 0.122,
              h + 0.03,
              z + Math.cos(theta + sign * 0.329) * 0.122,
              0.086,
              0.039,
              0.133,
              -0.21,
              theta,
            );
        }
    }
    if (id === 1) daisy(b, 0, 0.428, 0, 0.082, '#ffcc47');
  } else if (id === 3 || id === 9 || id === 10) {
    const colors =
      id === 3
        ? jade
        : id === 9
          ? ['#8a184c', '#aa3262', '#c84c69', '#e56e84']
          : ['#88361d', '#c54f27', '#e57537', '#f69a42'];
    for (let stem = 0; stem < 2; stem++) {
      const x = stem ? 0.114 : -0.119,
        h = (stem ? 0.92 : 0.71) * (id === 10 ? 1.33 : 1);
      b.rod(colors[0], [0, 0.02, 0], [x, h, 0], 0.023, 0.54);
      for (let j = 0; j < 5; j++)
        for (const side of [-1, 1]) {
          const u = 1 - j * 0.118;
          leaf(
            b,
            (x * (j + 1)) / 5,
            (0.157 + j * 0.147) * h,
            0,
            (side === 1 ? 0 : Math.PI) + j * (id === 10 ? 0.173 : 1.299) + stem * 1.812,
            (id === 10 ? 0.458 : 0.422) * u,
            (id === 10 ? 0.082 : 0.139) * u,
            0.193,
            colors[(j % 3) + 1],
            id === 3 ? 0.22 : 0.07,
            7,
            false,
            0.073,
          );
        }
      if (id === 9)
        for (let j = 0; j < 6; j++)
          b.add(pebble, '#dd4f79', x, h - 0.056 + j * 0.034, 0, 0.056 - j * 0.006, 0.053, 0.047);
    }
  } else if (id === 7) {
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4,
        x = Math.sin(a) * 0.157,
        z = Math.cos(a) * 0.157;
      b.add(tuft, '#ffedc4', x, 0.086, z, 0.058, 0.12, 0.056);
      leaf(b, x, 0.075, z, a, 0.246, 0.049, 0.687 + Math.sin(a) * 0.194, jade[i % 4], 0, 6, false, 0.086);
    }
    b.rod('#65a544', [0, 0.01, 0], [0.068, 1, 0], 0.024);
    for (let j = 0; j < 12; j++)
      b.add(
        pebble,
        '#efd6f6',
        0.068 + Math.sin(j * 2.4) * 0.073,
        0.98 + Math.cos(j) * 0.074,
        Math.cos(j * 2.4) * 0.073,
        0.039,
      );
  } else if (id === 8) {
    for (let k = 0; k < 5; k++) {
      const a = k * 2.4;
      b.rod('#4f8a2e', [0, 0, 0], [Math.sin(a) * 0.42, 0.76, Math.cos(a) * 0.42], 0.018, 0.55);
      for (let i = 0; i < 7; i++) {
        const t = (i + 1) / 8;
        for (const d of [-1, 1])
          leaf(
            b,
            Math.sin(a) * 0.42 * t,
            t * 0.76,
            Math.cos(a) * 0.42 * t,
            a + d * 1.14,
            0.278 * (1 - t) + 0.065,
            0.059,
            0.101,
            greens[1 + (i % 3)],
            0,
            3,
            false,
            0.042,
          );
      }
    }
    b.rod('#9ac949', [0, 0, 0], [0, 0.865, 0], 0.031);
    b.ring('#a6d43b', 0.11, 0.865, 0, 0.106, 0.029, 0, 0, 0, 13);
  } else if (id === 11) {
    for (let k = 0; k < 3; k++) {
      const a = k * 2.4,
        x = Math.sin(a) * 0.277,
        y = 0.34 + k * 0.175,
        z = Math.cos(a) * 0.242;
      b.post('#ffedb7', x, y * 0.5, z, 0.082, y, 0.63, 10);
      b.add(tuft, '#ffe8b1', x, y, z, 0.262, 0.093, 0.262);
      b.add(tuft, k % 2 ? '#db7336' : '#b34823', x, y + 0.08, z, 0.282, 0.19, 0.282);
      for (let i = 0; i < 5; i++)
        b.add(
          pebble,
          '#fff1b6',
          x + Math.sin(i * 2.4) * 0.16,
          y + 0.213,
          z + Math.cos(i * 2.4) * 0.16,
          0.045,
          0.024,
          0.043,
        );
    }
  }
  return b.build();
}
export function cropGeometry(id) {
  if (!prototypes.has(id)) {
    const model = buildCrop(id);
    model.userData.shared = true;
    prototypes.set(id, model);
  }
  return prototypes.get(id);
}
const lum = mat.clone();
lum.emissive.set('#879414');
lum.emissiveIntensity = 0.56;
export function cropObject(id) {
  return new T.Mesh(cropGeometry(id), id === 4 ? lum : mat);
}
export function createPlants(root, positions) {
  const layer = new T.Group();
  root.add(layer);
  const dummy = new T.Object3D(),
    buckets = new Map(),
    matrix = new T.Matrix4(),
    frustum = new T.Frustum(),
    bounds = new T.Sphere(new T.Vector3(), 1.58);
  const soilMat = new T.MeshLambertMaterial({
    color: '#52652d',
    opacity: 0.39,
    depthWrite: false,
    transparent: true,
  });
  const bedGeo = new T.CircleGeometry(1, 10).rotateX(-Math.PI / 2),
    beds = new T.InstancedMesh(bedGeo, soilMat, positions.length);
  beds.receiveShadow = true;
  layer.add(beds);
  for (const p of positions) {
    dummy.position.set(p.x, 0.019, p.z);
    dummy.scale.set(0.47, 1, 0.352);
    dummy.rotation.y = p.yaw;
    dummy.updateMatrix();
    beds.setMatrixAt(p.id, dummy.matrix);
  }
  function bucket(type) {
    if (!buckets.has(type)) {
      const mesh = new T.InstancedMesh(cropGeometry(type), type === 4 ? lum : mat, positions.length);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.count = 0;
      mesh.receiveShadow = true;
      layer.add(mesh);
      buckets.set(type, mesh);
    }
    return buckets.get(type);
  }
  function update(plants, t, active = [], reduced = false, camera) {
    layer.visible = !!plants.length;
    if (camera)
      frustum.setFromProjectionMatrix(
        matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      );
    for (const m of buckets.values()) m.count = 0;
    for (const p of plants) {
      if (p.growth < 0.02) continue;
      const pos = positions[p.id],
        working = active.includes(p.id) && !reduced;
      if (camera) {
        bounds.center.set(pos.x, 0.574, pos.z);
        if (!frustum.intersectsSphere(bounds)) continue;
      }
      const m = bucket(p.type);
      const g = (p.growth < 1 ? 0.084 + 0.678 * p.growth : 1) * QUALITIES[p.quality || 0].scale * pos.scale;
      dummy.position.set(pos.x, 0.041 + (working ? Math.sin(t * 9) * 0.027 + p.work * 0.124 : 0), pos.z);
      dummy.rotation.set(
        working ? Math.sin(t * 13) * 0.085 : 0,
        pos.yaw,
        working ? Math.cos(t * 10) * 0.091 : reduced ? 0 : Math.sin(t * 1.4 + pos.z + pos.x * 0.48) * 0.037,
      );
      dummy.scale.setScalar(g);
      dummy.updateMatrix();
      m.setMatrixAt(m.count++, dummy.matrix);
    }
    for (const m of buckets.values()) {
      m.visible = !!m.count;
      if (m.count) m.instanceMatrix.needsUpdate = true;
    }
  }
  function dispose() {
    layer.removeFromParent();
    for (const m of buckets.values()) m.dispose();
    beds.dispose();
    bedGeo.dispose();
    soilMat.dispose();
  }
  return { update, dispose };
}
