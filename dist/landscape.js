import * as T from 'three';
import { Maker, groupAt, matte, glow, seeded, pebble, daisy } from './craft.js';
import { wildlife } from './fauna.js';
import { celebration } from './ceremony.js';
import { windchime } from './windchimes.js';
import { vendor } from './actors.js';
import { skyDome, ground, backdrop, grove, CLIMATES } from './terrain.js';
import { market, lantern, table } from './architecture.js';
import { landmarks } from './landmarks.js';
export { CLIMATES };
const wood = '#a45b2b',
  oak = '#d38a42',
  bark = '#6e4126';
function buildFestival(root, r, animated) {
  const stages = [];
  for (let i = 0; i < 5; i++) {
    const g = groupAt(root, -5, 0, 14.21),
      b = new Maker(),
      lit = new Maker();
    if (i === 0) {
      for (let j = 0; j < 8; j++) {
        const x = j * 0.47 - 1.64;
        b.box('#83441d', x, 0.166, 1.085, 0.478, 0.29, 0.334);
        for (let p = 0; p < 4; p++)
          b.add(
            pebble,
            p % 2 ? '#64aa32' : '#85c646',
            x + Math.cos(p * 2.46) * 0.157,
            0.361,
            1.086 + Math.sin(p * 2.46) * 0.158,
            0.081,
            0.162,
            0.149,
            0.585,
            j * 0.4,
            0.2,
          );
        daisy(b, x, 0.542, 1.164, 0.152, j % 2 ? '#fffdf2' : '#ffcb3a');
      }
      for (let j = 0; j < 17; j++)
        daisy(
          b,
          (j - 8) * 0.218,
          2.401 + 0.13 * Math.cos(j * 0.728),
          1.249,
          0.099,
          j % 3 ? '#fff6d6' : '#ffb700',
        );
    } else if (i === 1) {
      table(b, -3.737, -0.071);
      for (const d of [-1, 1]) {
        b.post(wood, -3.69, 0.216, d * 0.944, 0.267, 0.465);
        b.post('#deb272', -3.69, 0.472, d * 0.944, 0.303, 0.087);
      }
      b.post(wood, -4.661, 1.281, -0.351, 0.067, 2.674);
      b.post('#e97749', -4.661, 2.854, -0.351, 1.65, 0.563, 0.094, 12);
      b.post('#ffe4a0', -4.661, 2.555, -0.351, 1.674, 0.117, 1, 12);
    } else if (i === 2) {
      for (let j = 0; j < 8; j++)
        b.box(
          j % 2 ? '#708e44' : '#8ca640',
          3.95 + 0.284 * j,
          2.372,
          -0.063,
          0.307,
          0.127,
          2.044,
          0,
          0,
          0.086,
        );
      for (const x of [3.99, 5.96])
        for (const z of [-0.897, 0.811]) b.post('#be9445', x, 1.106, z, 0.083, 2.393);
      table(b, 4.99, 0.077, 2.132);
      for (let j = 0; j < 3; j++) b.ring('#f5c064', 4.342 + 0.647 * j, 1.841, -0.232, 0.257, 0.049, 0);
      const person = vendor(g, 2);
      person.name = 'bambooHost';
      person.position.set(5.167, 0, -0.51);
    } else if (i === 3) {
      table(b, -0.057, 4.313, 5.63);
      for (let j = 0; j < 5; j++)
        for (const d of [-1, 1]) {
          b.post(wood, -2 + j, 0.224, 4.313 + d * 0.896, 0.237, 0.461);
          b.post('#e69e4e', -2 + j, 0.476, 4.313 + d * 0.896, 0.276, 0.064);
        }
      const person = vendor(g, 3);
      person.position.set(-3.224, 0, 4.17);
      person.rotation.y = 1.57;
    } else {
      for (const z of [1.384, 5.951]) {
        const line = z > 3 ? 5.214 : 3.794;
        for (const x of [-5.881, 5.839]) b.post(wood, x, line * 0.5, z, 0.071, line + 0.035);
        for (let j = 0; j < 19; j++) {
          const x = -5.863 + j * 0.617,
            y = line - 0.665 * Math.sin((j * Math.PI) / 19),
            y2 = line - 0.665 * Math.sin(((j + 1) * Math.PI) / 19);
          b.rod(bark, [x, y, z], [x + 0.617, y2, z], 0.021);
          if (j % 2) lantern(b, lit, x, y - 0.408, z, 0.598, j % 4 === 1 ? '#ff7c3f' : '#ffce66');
          else b.tri([x - 0.156, y, z], [x + 0.178, y, z], [x, y - 0.434, z], j % 4 ? '#41947c' : '#ffda72');
        }
      }
      const person = vendor(g, 4);
      person.position.set(3.63, 0, 3.93);
      person.rotation.y = -1.676;
      const young = vendor(g, 1);
      young.position.set(1.213, 0, 5.345);
      young.rotation.y = 3.11;
    }
    if (b.i.length) b.mesh(g);
    if (lit.i.length) lit.mesh(g, glow, false);
    g.visible = false;
    stages.push(g);
  }
  return stages;
}
function atmosphere(root, id, r, animated) {
  const night = id === 4;
  const pts = [],
    count = night ? 228 : 123;
  for (let i = 0; i < count; i++) pts.push(r(-25, 25), r(0.29, night ? 5.75 : 7.6), r(-16, 23));
  const g = new T.BufferGeometry(),
    a = new T.Float32BufferAttribute(pts, 3);
  g.setAttribute('position', a);
  const sparks = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: { t: { value: 0 }, night: { value: night ? 1 : 0 } },
      vertexShader: `uniform float t,night;varying float opacity;void main(){vec3 p=position;float k=p.x*2.27+p.y;
   p.x+=.64*sin(t*.72+k)+.18*cos(t*2.+p.z);p.y+=.26*sin(t*.94+k);p.z+=sin(k+t*.46);
   vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp((65.+night*92.)/-v.z,2.,19.);opacity=(.53+.46*sin(t*1.87+k))*(1.-smoothstep(12.,34.,-v.z));}`,
      fragmentShader: `uniform float night;varying float opacity;void main(){float d=length(gl_PointCoord-.5); float a=1.-smoothstep(.032,.5,d);
   gl_FragColor=vec4(mix(vec3(1.,1.,.85),vec3(.91,1.,.43),night),a*a*opacity);}`,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  root.add(sparks);
  animated.push((t) => (sparks.material.uniforms.t.value = t));
  if (night) return;
  for (let i = 0; i < 10; i++) {
    const group = groupAt(root, r(-17, 17), r(0.576, 1.221), r(-6, 14));
    const { x, y, z } = group.position;
    const wings = [];
    for (const side of [-1, 1]) {
      const b = new Maker();
      b.add(pebble, i % 2 ? '#ffe779' : '#fff9de', side * 0.113, 0, 0, 0.13, 0.025, 0.092);
      b.add(pebble, i % 2 ? '#ffd14e' : '#ffc289', side * 0.08, -0.018, -0.076, 0.083, 0.023, 0.073);
      wings.push(b.mesh(group, glow, false));
    }
    animated.push((t) => {
      group.position.set(
        x + Math.sin(t * 0.82 + i) * 1.735,
        y + Math.cos(t * 1.83) * 0.23,
        z + Math.cos(t * 0.68) * 0.672,
      );
      group.rotation.y = Math.sin(t * 0.73 + i) * 1.87;
      wings.forEach((w, j) => (w.rotation.z = Math.sin(t * 14 + i) * (j ? 1 : -1) * 0.91));
    });
  }
}
export function createLandscape(id) {
  const root = new T.Group(),
    r = seeded(19482 + id * 1367),
    animated = [];
  const sky = skyDome(id, root),
    clouds = backdrop(root, id, r),
    wind = ground(root, id, r);
  grove(root, id, r);
  landmarks(root, id, r, animated);
  market(root, id, animated);
  const clue = windchime(root, id),
    subject = wildlife(root, id, animated);
  const party = id === 0 ? celebration(root) : null;
  const stages = id === 0 ? buildFestival(root, r, animated) : [];
  atmosphere(root, id, r, animated);
  const hosts = party ? ['marketHost', 'bambooHost'].map((key) => root.getObjectByName(key)) : [];
  let evening = false;
  function update(t, camera, level, reduced, fair = null, age = null) {
    if (party) {
      party(age, reduced);
      if (evening !== (age !== null)) {
        evening = age !== null;
        for (const host of hosts) host.visible = !evening;
        const u = sky.material.uniforms;
        u.zenith.value.set(evening ? '#38225d' : CLIMATES[0][0]);
        u.nearRidge.value.set(evening ? '#99516a' : CLIMATES[0][7][0]);
        u.farRidge.value.set(evening ? '#b37387' : CLIMATES[0][7][2]);
        u.horizon.value.set(evening ? '#ef8662' : CLIMATES[0][1]);
        u.night.value = evening ? 1 : 0;
      }
    }
    const seconds = reduced ? 0 : t;
    sky.position.copy(camera.position);
    clouds.rotation.y = seconds * 0.002;
    wind.value = seconds;
    clue(seconds, fair?.trails?.records[id], !!fair?.step);
    for (const fn of animated) fn(seconds);
    stages.forEach((g, i) => (g.visible = i < level));
  }
  return { root, update, subject };
}
