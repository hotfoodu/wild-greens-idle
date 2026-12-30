import * as T from 'three';
import { G, seeded } from './model-kit.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

export { seeded };
export const TAU = Math.PI * 2;
export const boxGeo = G('sq', () => new T.BoxGeometry());
export const softGeo = G('bevel', () => new RoundedBoxGeometry(1, 1, 1, 1, 0.09));
export const roundGeo = G('soft', () => new T.SphereGeometry(1, 12, 8));
export const pebble = G('pebble', () => new T.IcosahedronGeometry(1, 0));
export const tuft = G('tuft', () => new T.IcosahedronGeometry(1, 1));
export const bloom = G('bloom', () => new T.OctahedronGeometry(1));
export const canopy = G('crown', () => {
  const g = new T.IcosahedronGeometry(1, 1),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      q = 1 + Math.sin(x * 8.4 + y * 6.2 - z * 7.4) * 0.11 + Math.cos(x * 19 - z * 3) * 0.08;
    p.setXYZ(i, x * q, y * q, z * q);
  }
  g.computeVertexNormals();
  return g;
});
export const cylinder = (a = 1, b = 1, n = 10) =>
  G('cylinder' + [a, b, n].join('/'), () => new T.CylinderGeometry(a, b, 1, n));
export const torus = (r, t = 0.03, n = 20) =>
  G('ring' + [r, t, n].join('/'), () => new T.TorusGeometry(r, t, 5, n));
export const mat = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.91,
  metalness: 0,
  side: T.DoubleSide,
});
export const matte = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
export const glow = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false });
const up = new T.Vector3(0, 1, 0),
  v = new T.Vector3(),
  tangent = new T.Vector3(),
  light = new T.Color(),
  normal = new T.Matrix3(),
  tr = new T.Matrix4(),
  q = new T.Quaternion(),
  ang = new T.Euler(),
  off = new T.Vector3(),
  scale = new T.Vector3();
const ccache = new Map();
function getColor(c) {
  if (c?.isColor) return c;
  if (!ccache.has(c)) ccache.set(c, new T.Color(c));
  return ccache.get(c);
}
// Build once into indexed vertex-colour buffers. One draw per moving piece,
// without one draw call per flower, plank, rafter, tuft or stitch.
export class Maker {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.i = [];
  }
  geo(g, color, matrix, shade = 0.12) {
    const a = g.attributes.position,
      n = g.attributes.normal,
      idx = g.index?.array,
      base = this.p.length / 3;
    if (!n) g.computeVertexNormals();
    normal.getNormalMatrix(matrix);
    const col = getColor(color);
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i).applyMatrix4(matrix);
      tangent.fromBufferAttribute(g.attributes.normal, i).applyNormalMatrix(normal);
      const ao =
        1 -
        shade * 0.34 +
        shade *
          Math.min(
            0.9,
            Math.max(
              -1,
              (v.y - matrix.elements[13]) /
                (Math.abs(matrix.elements[5]) +
                  Math.abs(matrix.elements[1]) +
                  Math.abs(matrix.elements[9]) +
                  0.01),
            ),
          );
      this.p.push(v.x, v.y, v.z);
      this.n.push(tangent.x, tangent.y, tangent.z);
      this.c.push(col.r * ao, col.g * ao, col.b * ao);
    }
    if (idx) {
      for (let i = 0; i < idx.length; i++) this.i.push(base + idx[i]);
    } else for (let i = 0; i < a.count; i++) this.i.push(base + i);
    return this;
  }
  add(g, c, x, y, z, w = 1, h = w, d = w, rx = 0, ry = 0, rz = 0, shade = 0.12) {
    tr.compose(off.set(x, y, z), q.setFromEuler(ang.set(rx, ry, rz)), scale.set(w, h, d));
    return this.geo(g, c, tr, shade);
  }
  box(c, x, y, z, w, h, d, ry = 0, rz = 0, rx = 0) {
    return this.add(boxGeo, c, x, y, z, w, h, d, rx, ry, rz);
  }
  soft(c, x, y, z, w, h, d, ry = 0, rz = 0, rx = 0) {
    return this.add(softGeo, c, x, y, z, w, h, d, rx, ry, rz);
  }
  ball(c, x, y, z, w, h = w, d = w, ry = 0, rz = 0, rx = 0) {
    return this.add(roundGeo, c, x, y, z, w, h, d, rx, ry, rz);
  }
  clump(c, x, y, z, w, h = w, d = w, angle = 0) {
    return this.add(canopy, c, x, y, z, w, h, d, 0, angle, 0, 0.29);
  }
  post(c, x, y, z, r, h, top = 1, n = 9) {
    return this.add(cylinder(top, 1, n), c, x, y, z, r, h, r);
  }
  ring(c, x, y, z, r, t = 0.02, rx = Math.PI / 2, ry = 0, rz = 0, n = 20) {
    return this.add(torus(r, t, n), c, x, y, z, 1, 1, 1, rx, ry, rz);
  }
  rod(c, a, b, r, ratio = 0.9, n = 7) {
    const delta = new T.Vector3().fromArray(b).sub(off.fromArray(a)),
      len = delta.length();
    tr.compose(
      off.addScaledVector(delta, 0.5),
      q.setFromUnitVectors(up, delta.normalize()),
      scale.set(r, len, r),
    );
    return this.geo(cylinder(ratio, 1, n), c, tr);
  }
  tri(a, b, c, tint, second = tint, third = tint) {
    const base = this.p.length / 3;
    v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    tangent.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    v.cross(tangent).normalize();
    this.p.push(...a, ...b, ...c);
    this.i.push(base, base + 1, base + 2);
    for (const col of [tint, second, third]) {
      light.copy(getColor(col));
      this.c.push(light.r, light.g, light.b);
      this.n.push(v.x, v.y, v.z);
    }
    return this;
  }
  quad(a, b, c, d, tint, top = tint) {
    return this.tri(a, b, c, tint, tint, top).tri(a, c, d, tint, top, top);
  }
  build() {
    const g = new T.BufferGeometry();
    for (const [key, src] of [
      ['position', this.p],
      ['normal', this.n],
      ['color', this.c],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(src, 3));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return g;
  }
  mesh(root, material = mat, shadow = true) {
    const m = new T.Mesh(this.build(), material);
    m.castShadow = shadow;
    m.receiveShadow = true;
    root?.add(m);
    return m;
  }
}
export function combine(group) {
  group.updateMatrixWorld(true);
  const b = new Maker();
  group.traverse((obj) => {
    if (obj.isMesh) b.geo(obj.geometry, obj.material.color, obj.matrixWorld, 0.12);
  });
  return b.build();
}
export function groupAt(root, x = 0, y = 0, z = 0, ry = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  root.add(g);
  return g;
}
export function daisy(b, x, y, z, r, flower = '#fffbed', middle = '#ffa51a', roll = 0) {
  for (let k = 0; k < 6; k++) {
    const a = (k * TAU) / 6 + roll;
    b.add(
      pebble,
      flower,
      x + Math.sin(a) * r * 0.64,
      y + Math.cos(a) * r * 0.48,
      z + Math.cos(a) * r * 0.37,
      r * 0.36,
      r * 0.23,
      r * 0.57,
      -0.79,
      a,
      0,
    );
  }
  b.add(tuft, middle, x, y + 0.065 * r, z + 0.14 * r, 0.42 * r, 0.31 * r, 0.36 * r);
}
// Contact shadows are still visible on integrated GPUs with sun shadows off.
export function blob(parent, x, z, w, d, opacity = 0.31, y = 0.029) {
  const geometry = G('blob-plane', () => new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  geometry.userData.shared = true;
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { a: { value: opacity } },
    vertexShader:
      'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 v;uniform float a;void main(){gl_FragColor=vec4(.075,.181,.105,a*(1.-smoothstep(.09,.5,length(v-.5))));}',
  });
  const m = new T.Mesh(geometry, mat);
  m.scale.set(w, 1, d);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
