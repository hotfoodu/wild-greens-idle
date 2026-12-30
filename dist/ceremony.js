// A short, replayable in-engine sequence. Never changes the real avatar pose,
// selected gear, camera orbit or time recorded in the player's save.
import * as T from 'three';
import { Maker, groupAt, glow, tuft, pebble, seeded, daisy } from './craft.js';
import { vendor } from './actors.js';

export function celebration(root) {
  const g = groupAt(root, -5, 0, 18.48),
    random = seeded(935177),
    embers = new Maker(),
    food = new Maker(),
    guests = [];
  g.visible = false;
  for (const [id, x, z, ry] of [
    [0, -1.93, -0.904, 0.45],
    [2, 1.32, -0.901, -0.73],
  ]) {
    const person = vendor(g, id);
    person.position.set(x, 0.006, z);
    person.rotation.y = ry;
    guests.push({ person, ry });
  }
  for (const d of [-1, 1]) {
    const x = 2.53 * d;
    food.post('#236168', x, 1.091, 0, 0.148, 0.304, 0.72);
    for (let j = -2; j <= 2; j++) {
      food.rod('#3b8f43', [x, 1.18, 0], [x + j * 0.067, 1.48 + Math.cos(j) * 0.069, 0.067], 0.015);
      daisy(food, x + j * 0.067, 1.478 + Math.cos(j) * 0.069, 0.067, 0.1, j % 2 ? '#ffe476' : '#fffcca');
    }
  }
  for (let j = -2; j <= 2; j++) {
    const x = j * 0.764 + 0.111;
    for (let k = 0; k < 2; k++) {
      food.post('#fbf7dd', x, 0.949, k ? 0.296 : -0.3, 0.077, 0.144, 1.19);
      food.post('#cca041', x, 1.026, k ? 0.296 : -0.3, 0.079, 0.012);
    }
    for (let k = 0; k < 7; k++) {
      const a = k * 2.42;
      food.add(
        pebble,
        ['#bee052', '#e67428', '#cee537', '#fcd570', '#f7e1bd'][j + 2],
        x + 0.124 * Math.sin(a),
        1.1 + 0.034 * Math.cos(k),
        0.12 * Math.cos(a),
        0.068,
        0.086,
        0.092,
      );
    }
  }
  for (let i = 0; i < 7; i++) {
    const z = 1.68 + random(-0.2, 0.26),
      x = i * 1.716 - 5.28;
    food.post('#ffa244', x, 0.136, z, 0.18, 0.28);
    embers.add(tuft, '#ffea88', x, 0.307, z, 0.143, 0.192, 0.136);
  }
  food.mesh(g);
  embers.mesh(g, glow, false);
  const halo = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader:
      'attribute float size;varying float glow;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(980.*size/-p.z,6.,255.);glow=size;}',
    fragmentShader:
      'varying float glow;void main(){float d=length(gl_PointCoord-.5);float f=1.-smoothstep(.0,.5,d);gl_FragColor=vec4(1.,.527,.122,.59*f*f);}',
  });
  const lights = [],
    sizes = [];
  for (const z of [-2.886, 1.681])
    for (let j = 1; j < 19; j += 2) {
      lights.push(-5.863 + j * 0.617, (z > 0 ? 4.806 : 3.386) - 0.665 * Math.sin((j * Math.PI) / 19), z);
      sizes.push(1.31);
    }
  for (let j = 0; j < 7; j++) {
    lights.push(j * 1.716 - 5.28, 0.346, 1.68);
    sizes.push(1.08);
  }
  const points = new T.BufferGeometry();
  points.setAttribute('position', new T.Float32BufferAttribute(lights, 3));
  points.setAttribute('size', new T.Float32BufferAttribute(sizes, 1));
  const shine = new T.Points(points, halo);
  g.add(shine);
  const b = new Maker();
  b.post('#ffad49', 0, 0.169, 0, 0.185, 0.434, 1.22, 9);
  b.post('#ffe59b', 0, 0.019, 0, 0.19, 0.091, 0.91);
  b.post('#fff1bd', 0, 0.392, 0, 0.231, 0.054, 0.837);
  const paper = new T.InstancedMesh(b.build(), glow, 51);
  paper.frustumCulled = false;
  g.add(paper);
  const marker = new T.Object3D();
  const lanterns = Array.from({ length: paper.count }, () => [
    random(-19, 19),
    random(-26, -3),
    random(0.56, 1.323),
    random(0, 12),
    random(0.63, 1.52),
  ]);
  const light = new T.PointLight('#ffae55', 12.8, 12, 1.66);
  light.position.set(0, 3.2, -0.324);
  g.add(light);
  return (time, still) => {
    g.visible = time !== null;
    if (!g.visible) return;
    const t = still ? 6 : time;
    guests.forEach(({ person, ry }, i) => {
      person.rotation.y = ry + Math.sin(t * 1.38 + i * 2) * 0.204;
      person.position.y = 0.026 * Math.sin(t * 2.256 + i);
    });
    light.intensity = Math.min(1, 0.34 + t / 2) * 14 + 0.615 * Math.sin(t * 3);
    lanterns.forEach(([x, z, k, phase, scale], i) => {
      const y = 2.84 + ((phase + t * k * 0.74) % 17);
      marker.position.set(x + Math.sin(t * 0.27 + phase) * 0.94, y, z);
      marker.rotation.set(0.026, phase, 0.125 * Math.sin(t * 0.61 + phase));
      marker.scale.setScalar(scale);
      marker.updateMatrix();
      paper.setMatrixAt(i, marker.matrix);
    });
    paper.instanceMatrix.needsUpdate = true;
  };
}
export function screenplay(camera, age, still) {
  const time = still ? 4.45 : Math.min(1, age / 17),
    u = still ? 0.546 : time * time * (3 - 2 * time);
  const aim = new T.Vector3(-5.05 + 0.327 * Math.cos(u * 4), 1.451 + u * 0.105, 18.06);
  const a = -0.368 + u * 0.796,
    r = 10.43 - 3.429 * u + 1.981 * Math.sin(u * Math.PI);
  camera.position.set(aim.x + r * Math.sin(a), 3.2 + 2.282 * (1 - u), aim.z + r * Math.cos(a));
  camera.lookAt(aim);
  camera.updateMatrixWorld(true);
  return camera.position.distanceTo(aim);
}
export const SUBTITLES = [
  [0, '桂婶', '再等一等，还有个人没坐下呢。'],
  [4.25, '阿湛', '水车歇了，竹篾也收好了。咱们都在呀。'],
  [8.15, '阿萤', '这把空椅子，是留给背着竹篓的那个人。'],
  [12.52, '桂婶', '忙了一个春天。来，第一碗留给你。'],
];
